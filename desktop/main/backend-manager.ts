import { spawn, type ChildProcess } from 'child_process'
import { app } from 'electron'
import { join } from 'path'
import http from 'http'

export class BackendManager {
  private process: ChildProcess | null = null
  private port: number = 8000
  private baseUrl: string = 'http://127.0.0.1:8000'

  async start(): Promise<void> {
    const alreadyRunning = await this.isHealthy()
    if (alreadyRunning) {
      console.log('[Orbit Backend] FastAPI backend already running on port', this.port)
      return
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

      this.process.on('exit', (code) => {
        console.log(`[Orbit Backend] Process exited with code ${code}`)
        this.process = null
      })
    } catch (err) {
      console.error('[Orbit Backend] Failed to spawn Python backend:', err)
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

  private isHealthy(): Promise<boolean> {
    return new Promise((resolve) => {
      const req = http.get(`${this.baseUrl}/health`, { timeout: 1000 }, (res) => {
        resolve(res.statusCode === 200)
        res.resume()
      })
      req.on('error', () => resolve(false))
      req.on('timeout', () => {
        req.destroy()
        resolve(false)
      })
    })
  }
}
