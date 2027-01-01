import { useEffect, useRef, useState } from 'react'
import {
  BookOpen, Camera, ChevronLeft, ChevronRight, Hand, HandFist, LoaderCircle,
  LockKeyhole, Maximize, Minimize, Pause, Play, Settings as Gear, Video, VideoOff, X,
} from 'lucide-react'
import { Emblem } from './components/Emblem'
import { Guide, Panel, Settings } from './components/Panel'
import { Stage } from './components/Stage'
import { spells } from './components/spells'
import { capture } from './effects/capture'
import { loadPreferences, storageKey, type Preferences } from './preferences'
import type { Observation } from './tracking/gestures'
import { startSession } from './tracking/session'

type Mode = 'preview' | 'permission' | 'loading' | 'live'
type Modal = 'Gesture guide' | 'Settings' | 'Camera unavailable'
const empty: Observation = { hands: [], burst: false }

function App() {
  const video = useRef<HTMLVideoElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const background = useRef<HTMLImageElement>(null)
  const observation = useRef(empty)
  const cleanup = useRef<(() => void) | null>(null)
  const [mode, setMode] = useState<Mode>('preview')
  const [summary, setSummary] = useState('')
  const [error, setError] = useState('')
  const [modal, setModal] = useState<Modal | null>(null)
  const [index, setIndex] = useState(0)
  const [prefs, setPrefs] = useState(loadPreferences)
  const [full, setFull] = useState(false)
  const [message, setMessage] = useState('')
  const timer = useRef(0)
  const spell = spells[index]
  const live = mode === 'live'
  const busy = mode === 'permission' || mode === 'loading'
  const controller = live ? 'Stop camera' : busy ? 'Cancel' : 'Start camera'

  function notify(text: string) {
    setMessage(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setMessage(''), 3200)
  }

  function save(next: Preferences) {
    setPrefs(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      notify('Storage unavailable. Changes last until you reload.')
    }
  }

  function stop() {
    cleanup.current?.()
    cleanup.current = null
    observation.current = empty
    setMode('preview')
    setSummary('')
  }

  function start() {
    setModal(null)
    setMode('permission')
    let last = ''
    cleanup.current = startSession(video.current!, {
      loading: () => setMode('loading'),
      failure(reason) {
        stop()
        setError(reason)
        setModal('Camera unavailable')
      },
      update(result) {
        observation.current = result
        const text = result.burst ? 'Nova Burst' :
          result.hands.map(hand => hand.fist ? 'Void Charge' : 'Arcane Shield').sort().join(' + ') || 'Show an open palm to start'
        if (text !== last) {
          setMode('live')
          setSummary(text)
          last = text
        }
      },
    })
  }

  useEffect(() => {
    const hide = () => { if (document.hidden) stop() }
    const change = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('pagehide', stop)
    return () => {
      document.removeEventListener('fullscreenchange', change)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('pagehide', stop)
      cleanup.current?.()
      clearTimeout(timer.current)
    }
  }, [])

  function step(direction: number) {
    setIndex(i => (i + direction + spells.length) % spells.length)
  }
  useEffect(() => {
    if (modal || mode !== 'preview') return
    function keydown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'ArrowRight') step(1)
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  }, [modal, mode])

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch { notify('Full screen is unavailable in this browser.') }
  }
  async function snapshot() {
    try {
      await capture(video.current!, canvas.current!, background.current!, live, prefs.mirror)
      notify('Snapshot download started')
    } catch { notify('Could not save this frame. Please try again.') }
  }

  const playLabel = prefs.motion ? 'Pause animation' : 'Play animation'
  const screenLabel = full ? 'Exit full screen' : 'Full screen'
  return (
    <main className={'app' + (prefs.light ? ' light' : '') + (live ? ' live' : '')}>
      <picture>
        <source media="(orientation: portrait)" srcSet="/sanctum-portrait.webp" />
        <img className="landscape" width="1672" height="941" src="/sanctum.webp" ref={background} alt="" fetchPriority="high"/>
      </picture>
      <Stage {...{ video, canvas, observation, prefs, live }} spell={spell.id} />
      <header>
        <div className="brand"><img src="/mark.svg" width="42" height="42" alt=""/><span>Ordinary <b>HUD</b></span></div>
        <div className="status" role="status">
          <span className="dot"/>
          {live ? 'Camera live' : busy ? 'Connecting' : 'Preview mode'}
        </div>
        <nav aria-label="Tools">
          <button className="guide" aria-label="Gesture guide" onClick={e => {
            e.currentTarget.focus()
            setModal('Gesture guide')
          }}>
            <BookOpen/><span>Gesture guide</span>
          </button>
          <span className="divider"/>
          <button className="icon" aria-label="Settings" title="Settings" onClick={e => {
            e.currentTarget.focus()
            setModal('Settings')
          }}><Gear /></button>
          {document.fullscreenEnabled && <button className="icon" title={screenLabel} aria-label={screenLabel}
            onClick={toggleFullscreen}>{full ? <Minimize /> : <Maximize />}</button>}
        </nav>
      </header>

      {!live && <div className="arrows">
        <button aria-label="Previous spell" title="Previous spell (←)" onClick={() => step(-1)}><ChevronLeft /></button>
        <button aria-label="Next spell" title="Next spell (→)" onClick={() => step(1)}><ChevronRight /></button>
      </div>}

      <section className="console" aria-label="Spell controls">
        {live ? <h1 className="reading" aria-live="polite">{summary}</h1> :
          <div aria-live="polite" aria-atomic="true" className="description">
            <h1><i/>{spell.name}<i/></h1>
            <div className="hint">
              {index === 0 ? <Hand /> : <HandFist/>}
              {index === 2 && <HandFist className="second-fist"/>}
              {spell.hint}
            </div>
          </div>}
        <div className="dock">
          {!live && <>
            <div className="group choices" role="group" aria-label="Preview spells">
              {spells.map((item, i) => <button key={item.id} aria-label={item.name}
                title={item.name} aria-pressed={index === i} onClick={() => setIndex(i)}>
                <Emblem id={item.id}/>
              </button>)}
            </div>
            <span className="divider"/>
          </>}
          <button className="primary" onClick={mode === 'preview' ? start : stop}>
            {live ? <VideoOff/> : busy ? <X /> : <Video/>}{controller}
          </button>
          <span className="divider"/>
          <div className="group utilities">
            <button className="icon" title={playLabel} aria-label={playLabel} onClick={() => save({ ...prefs, motion: !prefs.motion })}>
              {prefs.motion ? <Pause /> : <Play />}
            </button>
            <button className="icon" title="Save snapshot" aria-label="Save snapshot" onClick={snapshot}><Camera/></button>
          </div>
        </div>
        <div className="privacy" role="status">
          {busy ? <><LoaderCircle className="spin"/>{mode === 'permission' ?
            'Allow camera access in your browser' : 'Loading hand tracking…'}</> :
            <><LockKeyhole />Camera feed stays on your device</>}
        </div>
      </section>
      {modal && <Panel title={modal} close={() => setModal(null)}>
        {modal === 'Gesture guide' && <Guide select={live ? undefined : i => { setIndex(i); setModal(null) }}/>}
        {modal === 'Settings' && <Settings prefs={prefs} save={save}/>}
        {modal === 'Camera unavailable' && <>
          <p>{error}</p>
          <div className="actions">
            <button className="text" onClick={() => setModal(null)}>Stay in preview</button>
            <button className="primary" onClick={start}><Video/>Try again</button>
          </div>
        </>}
      </Panel>}
      <div className="toast" role="status">{message}</div>
    </main>
  )
}

export default App
