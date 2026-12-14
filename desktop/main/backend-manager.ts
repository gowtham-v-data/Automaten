import { spawn, type ChildProcess } from 'child_process'
import { app } from 'electron'
import { join } from 'path'
import http from 'http'
import net from 'net'

const CLOUD_BACKEND_URL = 'https://clover-37ii.onrender.com'

export class BackendManager {
  private process: ChildProcess | null = null
  private port: number = 8000
  private baseUrl: string = 'http://127.0.0.1:8000'

  getUrl(): string {
    return this.baseUrl
  }

  async start(): Promise<void> {
    // 1. Check if Automaten backend is already running on 8000
    if (await this.isOrbitBackendHealthy('http://127.0.0.1:8000')) {
      this.port = 8000
      this.baseUrl = 'http://127.0.0.1:8000'
      console.log('[Orbit Backend] FastAPI backend already running on port', this.port)
      return
    }

    // 2. If 8000 is occupied by another unrelated server (e.g., simple_server.py), switch to 18765
    const port8000Free = await this.isPortFree(8000)
    if (!port8000Free) {
      if (await this.isOrbitBackendHealthy('http://127.0.0.1:18765')) {
        this.port = 18765
        this.baseUrl = 'http://127.0.0.1:18765'
        console.log('[Orbit Backend] FastAPI backend already running on port', this.port)
        return
      }
      this.port = 18765
      this.baseUrl = 'http://127.0.0.1:18765'
      console.warn('[Orbit Backend] Port 8000 is in use by another app; starting Automaten backend on port 18765')
    } else {
      this.port = 8000
      this.baseUrl = 'http://127.0.0.1:8000'
    }

    const projectRoot = app.isPackaged ? process.resourcesPath : app.getAppPath()
    const env = {
      ...process.env,
      ORBIT_DB_PATH: join(app.getPath('userData'), 'orbit_ai.db'),
      PYTHONUNBUFFERED: '1'
    }

    try {
      this.process = spawn(
        'python',
        ['-m', 'uvicorn', 'backend.main:app', '--host', '127.0.0.1', '--port', String(this.port)],
        {
          cwd: projectRoot,
          env,
          stdio: ['ignore', 'pipe', 'pipe'],
          windowsHide: true
        }
      )

      this.process.stdout?.on('data', (chunk: Buffer) => {
        const line = chunk.toString().trim()
        if (line) console.log(`[Backend] ${line}`)
      })

      this.process.stderr?.on('data', (chunk: Buffer) => {
        const line = chunk.toString().trim()
        if (line) console.log(`[Backend] ${line}`)
      })

      this.process.on('error', (err) => {
        console.error('[Orbit Backend] Python spawn error, falling back to cloud backend:', err.message)
        this.process = null
        this.baseUrl = CLOUD_BACKEND_URL
      })

      this.process.on('exit', (code) => {
        console.log(`[Orbit Backend] Process exited with code ${code}`)
        this.process = null
        if (code !== 0 && code !== null) {
          this.baseUrl = CLOUD_BACKEND_URL
        }
      })
    } catch (err) {
      console.error('[Orbit Backend] Failed to spawn Python backend, falling back to cloud:', err)
      this.baseUrl = CLOUD_BACKEND_URL
    }
  }

  async getStatus(): Promise<{ running: boolean; url: string }> {
    const running = await this.isHealthy()
    return { running, url: this.baseUrl }
  }

  stop(): void {
    if (this.process) {
      try {
        this.process.kill()
      } catch {
        // Ignore errors during shutdown
      }
      this.process = null
    }
  }

  private isPortFree(port: number): Promise<boolean> {
    return new Promise((resolve) => {
      const server = net.createServer()
      server.once('error', () => resolve(false))
      server.once('listening', () => {
        server.close(() => resolve(true))
      })
      server.listen(port, '127.0.0.1')
    })
  }

  private isOrbitBackendHealthy(url: string): Promise<boolean> {
    return new Promise((resolve) => {
      const req = http.get(`${url}/health`, { timeout: 1000 }, (res) => {
        if (res.statusCode !== 200) {
          res.resume()
          resolve(false)
          return
        }
        let raw = ''
        res.setEncoding('utf8')
        res.on('data', (c) => { raw += c })
        res.on('end', () => {
          resolve(raw.includes('project-orbit-backend'))
        })
      })
      req.on('error', () => resolve(false))
      req.on('timeout', () => {
        req.destroy()
        resolve(false)
      })
    })
  }

  private isHealthy(): Promise<boolean> {
    if (this.baseUrl.startsWith('https://')) return Promise.resolve(true)
    return this.isOrbitBackendHealthy(this.baseUrl)
  }
}
