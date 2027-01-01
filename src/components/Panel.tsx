import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { Check, LockKeyhole, Moon, Sun, X } from 'lucide-react'
import { Emblem } from './Emblem'
import { spells } from './spells'
import type { Preferences } from '../preferences'

export function Panel({ title, children, close }: { title: string, children: ReactNode, close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const node = dialog.current!
    const trigger = document.activeElement
    node.showModal()
    return () => {
      node.close()
      if (trigger instanceof HTMLElement) trigger.focus()
    }
  }, [])
  return <dialog ref={dialog} aria-labelledby="panel-title" onCancel={close}
    onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className="panel">
      <div className="panel-top">
        <h2 id="panel-title">{title}</h2>
        <button className="icon" onClick={close} aria-label="Close"><X /></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function Guide({ select }: { select?: (index: number) => void }) {
  return <>
    <p>Start the camera and face a light source. Keep your hands in frame with your palms facing the lens.</p>
    <div className="lessons">
      {spells.map((spell, index) => <div key={spell.id} className="lesson">
        <Emblem id={spell.id} />
        <div><h3>{spell.name}</h3><p>{spell.hint}.</p></div>
        {select && <button className="text" onClick={() => select(index)} aria-label={'Preview ' + spell.name}>Preview</button>}
      </div>)}
    </div>
    <div className="note"><LockKeyhole size={16}/>Camera frames are processed on this device. Only snapshots you choose to download are saved.</div>
  </>
}

export function Settings({ prefs, save }: { prefs: Preferences, save: (p: Preferences) => void }) {
  const toggle = (key: 'mirror' | 'sparks' | 'motion', title: string) =>
    <button className="setting" role="switch" aria-checked={prefs[key]}
      onClick={() => save({ ...prefs, [key]: !prefs[key] })}>
      {title}<span className="switch"><span /></span>
    </button>

  return <>
    <div className="setting">Theme
      <button className="text" onClick={() => save({ ...prefs, light: !prefs.light })}
        aria-label={prefs.light ? 'Light theme, switch to dark' : 'Dark theme, switch to light'}>
        {prefs.light ? <><Sun size={17}/>Light</> : <><Moon size={17}/>Dark</>}
      </button>
    </div>
    <label className="setting range">Effect size
      <input type="range" min="70" max="120" step="5" value={prefs.size} aria-label="Effect size"
        onChange={e => save({ ...prefs, size: Number(e.target.value) })}/>
      <span>{prefs.size}%</span>
    </label>
    {toggle('sparks', 'Particles')}
    {toggle('motion', 'Animate effects')}
    {toggle('mirror', 'Mirror camera')}
    <p className="note"><Check size={16}/>Preferences apply immediately on this device.</p>
  </>
}
