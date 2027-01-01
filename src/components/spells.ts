import type { Spell } from '../tracking/gestures'

export const spells: {id: Spell, name: string, gesture: string, hint: string}[] = [
  { id: 'shield', name: 'Arcane Shield', gesture: 'Open palm', hint: 'Open your palm to summon a shield' },
  { id: 'charge', name: 'Void Charge', gesture: 'Closed fist', hint: 'Close your fist to gather energy' },
  { id: 'burst', name: 'Nova Burst', gesture: 'Two fists', hint: 'Bring both fists together to release a burst' },
]
