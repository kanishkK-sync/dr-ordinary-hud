import type { Spell } from '../tracking/gestures'

export function Emblem({ id }: { id: Spell }) {
  return <svg viewBox="-24 -24 48 48" className={'emblem ' + id} fill="none" stroke="currentColor" aria-hidden="true">
    {id === 'shield' && <>
      <circle r="20" strokeWidth="1.6"/><circle r="17.5" strokeDasharray="1 2"/>
      <rect x="-11" y="-11" width="22" height="22" strokeWidth="1.5"/>
      <rect x="-11" y="-11" width="22" height="22" strokeWidth="1.5" transform="rotate(45)"/>
      <circle r="7"/><path d="M0-6 2-2 6 0 2 2 0 6 -2 2 -6 0 -2-2Z" fill="currentColor"/>
    </>}
    {id === 'charge' && <>
      <circle r="18.5" strokeDasharray="8 2 2 2"/>
      <path d="M0-22 19 11H-19ZM0 22 19-11H-19Z" strokeWidth="1.6"/>
      <circle r="8" strokeWidth="1.4"/><path d="M0-8 5 0 0 8 -5 0Z" fill="currentColor"/>
    </>}
    {id === 'burst' && <>
      <circle r="16" strokeDasharray="2 2"/>
      <path d="M0-23 4-10 16-16 10-4 23 0 10 4 16 16 4 10 0 23 -4 10 -16 16 -10 4 -23 0 -10-4 -16-16 -4-10Z" strokeWidth="1.5"/>
      <path d="M0-14 3-3 14 0 3 3 0 14 -3 3 -14 0 -3-3Z" fill="currentColor"/>
    </>}
  </svg>
}
