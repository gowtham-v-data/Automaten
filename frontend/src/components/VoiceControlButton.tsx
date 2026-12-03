import { useState, useRef } from 'react'
import { Mic, MicOff, Volume2, VolumeX, Loader2 } from 'lucide-react'
import clsx from 'clsx'
import { useTabStore } from '@/stores/tabStore'
import { useUIStore } from '@/stores/uiStore'
import { useAIStore } from '@/stores/aiStore'

import { API_BASE } from '@/lib/api'

export default function VoiceControlButton() {
  const [listening, setListening] = useState(false)
  const [processing, setProcessing] = useState(false)
  const [ttsEnabled, setTtsEnabled] = useState(true)
  const [showPopover, setShowPopover] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [statusText, setStatusText] = useState('')

  const recorderRef = useRef<MediaRecorder | null>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const chunksRef = useRef<Blob[]>([])

  const speak = (text: string) => {
    if (!ttsEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    try {
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text.slice(0, 300))
      utter.rate = 1.05
      window.speechSynthesis.speak(utter)
    } catch {
      // Ignore TTS errors
    }
  }

  const executeVoiceTranscript = async (text: string) => {
    if (!text.trim()) return
    setProcessing(true)
    setStatusText('Interpreting command...')
    try {
      const pageContext = await window.orbit.page.getContext()
      const res = await fetch(`${API_BASE}/voice/interpret`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: text.trim(), page_context: pageContext })
      })
      if (!res.ok) throw new Error(`Voice API error (${res.status})`)
      const cmd = await res.json()
      const activeTab = useTabStore.getState().getActiveTab()

      switch (cmd.intent) {
        case 'back':
          if (activeTab) await useTabStore.getState().goBack(activeTab.id)
          break
        case 'forward':
          if (activeTab) await useTabStore.getState().goForward(activeTab.id)
          break
        case 'reload':
          if (activeTab) await useTabStore.getState().reload(activeTab.id)
          break
        case 'new_tab':
          await useTabStore.getState().createTab()
          break
        case 'navigate':
          if (cmd.url) {
            if (activeTab) await useTabStore.getState().navigateTab(activeTab.id, cmd.url)
            else await useTabStore.getState().createTab(cmd.url)
          }
          break
        case 'summarize':
          useUIStore.getState().openPanel('ai')
          await useAIStore.getState().summarizeCurrentPage()
          break
        case 'chat':
        default:
          useUIStore.getState().openPanel('ai')
          await useAIStore.getState().sendChatMessage(cmd.message || text)
          break
      }

      const reply = cmd.spoken_reply || `Executed: ${cmd.intent}`
      setStatusText(reply)
      speak(reply)
    } catch (err) {
      setStatusText(err instanceof Error ? err.message : 'Voice command failed')
    } finally {
      setProcessing(false)
    }
  }

  const stopRecording = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop()
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setListening(false)
  }

  const toggleMic = async () => {
    if (listening) {
      stopRecording()
      return
    }

    setShowPopover(true)
    setStatusText('Requesting microphone...')

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      streamRef.current = stream
      chunksRef.current = []

      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm' })
      recorderRef.current = recorder

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data)
      }

      recorder.onstop = async () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        if (blob.size < 500) {
          setStatusText('Recording too short—click Mic, speak, then click Mic again to stop.')
          return
        }
        setProcessing(true)
        setStatusText('Transcribing speech...')
        try {
          const form = new FormData()
          form.append('file', blob, 'voice.webm')
          const res = await fetch(`${API_BASE}/voice/transcribe`, {
            method: 'POST',
            body: form
          })
          const data = await res.json().catch(() => ({}))
          if (!res.ok) throw new Error(data.detail || `Transcription failed (${res.status})`)
          const spoken = (data.transcript || '').trim()
          setTranscript(spoken)
          if (spoken) {
            await executeVoiceTranscript(spoken)
          } else {
            setStatusText('No speech detected. Try again or type below.')
            setProcessing(false)
          }
        } catch (err) {
          setStatusText(err instanceof Error ? err.message : 'Transcription failed')
          setProcessing(false)
        }
      }

      recorder.start()
      setListening(true)
      setStatusText('Listening... Speak now, then click the Mic icon again to run.')
    } catch (err) {
      setListening(false)
      setStatusText(
        `Microphone unavailable (${err instanceof Error ? err.message : 'permission denied'}). Type a command below.`
      )
    }
  }

  return (
    <div className="relative no-drag shrink-0">
      <button
        onClick={toggleMic}
        title={listening ? 'Stop listening & execute' : 'Voice Control (Click to speak)'}
        className={clsx(
          'p-1.5 rounded transition-colors',
          listening
            ? 'bg-red-500/20 text-red-400 animate-pulse'
            : showPopover
              ? 'bg-chrome-active text-orbit-400'
              : 'hover:bg-chrome-hover text-chrome-text-secondary'
        )}
      >
        {processing ? (
          <Loader2 size={14} className="animate-spin text-orbit-400" />
        ) : listening ? (
          <Mic size={14} />
        ) : (
          <MicOff size={14} />
        )}
      </button>

      {showPopover && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setShowPopover(false)} />
          <div className="absolute right-0 top-full mt-1 z-50 w-72 bg-chrome-surface border border-chrome-border rounded-lg shadow-xl p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-chrome-text">Voice Control</span>
              <button
                onClick={() => setTtsEnabled(!ttsEnabled)}
                className="p-1 rounded hover:bg-chrome-hover text-chrome-text-secondary"
                title={ttsEnabled ? 'Mute spoken replies' : 'Enable spoken replies'}
              >
                {ttsEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                executeVoiceTranscript(transcript)
              }}
              className="flex gap-1.5"
            >
              <input
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="e.g., Go to YouTube / Summarize page"
                className="flex-1 h-7 px-2 bg-chrome-bg border border-chrome-border rounded text-xs text-chrome-text outline-none focus:border-orbit-500"
              />
              <button
                type="submit"
                disabled={!transcript.trim() || processing}
                className="px-2.5 py-1 rounded bg-orbit-600 hover:bg-orbit-700 text-white text-xs disabled:opacity-40"
              >
                Run
              </button>
            </form>

            {statusText && (
              <p className="text-[11px] text-chrome-text-secondary">{statusText}</p>
            )}
          </div>
        </>
      )}
    </div>
  )
}
