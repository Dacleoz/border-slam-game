import { gradeOf } from './beat.js'
import { START } from './hype.js'
import { cold } from './zones.js'
import { under } from './surprises.js'

// Coordinate relative al pavimento. Il palco è sul bordo y = 0.
export const start = () => ({
  mode: 'pit', x: .5, y: .57, score: 0, last: -1, jump: -1, hype: START, fed: 0,
  zones: cold(), gate: false, crew: 0,
  stats: { perfect: 0, good: 0, miss: 0, streak: 0, best: 0, won: [], lost: [], ignored: 0 }
})
export const hands = y => .5 + .215 * Math.sin(8 * y - 1.1)

const limit = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const stageX = x => limit(x, .17, .83)
export const micEdge = .6
const PAUSE = .38 // evita che un doppio tocco faccia salire e tuffare insieme
export const SIDE = .25, DASH = .35, BRACE = .5

export const open = (p, id) => p.event?.id === id && !p.event.done && !p.event.lost
// Sul palco, in volo o sulle mani: qui il concerto aspetta.
export const aloft = p => ['stage', 'dive', 'surf'].includes(p.mode)
export const micLive = p => open(p, 'chorus')
const helping = p => ['surfer', 'fallen'].includes(p.surprise?.kind)
// Il palco si apre accendendo tutta la sala. Alcuni eventi lo aprono da soli, gli altri lo bloccano finché durano.
// Resta bloccato anche mentre c'è qualcuno da aiutare: una cosa alla volta.
export function stageFree(p) {
  const { event } = p
  if (event && !event.done && !event.lost) return ['chorus', 'dive', 'surf'].includes(event.id)
  return p.gate && !helping(p)
}
const pogoOnly = p => open(p, 'pogo') || open(p, 'finale')
const shoulder = ({ surprise: s, x, y }) => s?.kind === 'mosher' && Math.abs(s.x - x) < .5 && Math.abs(s.y - y) < .13

export function action(p) {
  if (p.mode === 'stage') return micLive(p) && p.x >= micEdge ? 'Mic Grab' : 'Tuffati'
  if (p.ring) return p.ring.phase !== 'bump' || p.ring.down ? '' : p.mode === 'rowing' ? 'Salta' : 'Spallata'
  if (p.mode !== 'pit') return ''
  if (open(p, 'wall')) return 'Carica'
  if (open(p, 'lighters')) return p.event.lit ? '' : 'Accendi'
  if (under(p, 'fallen')) return 'Rialza'
  if (under(p, 'surfer')) return 'Rilancia'
  if (pogoOnly(p) || (!p.gate && !stageFree(p))) return 'Poga'
  if (stageFree(p) && p.y < .08 && stageX(p.x) === p.x) return 'Sali'
  return shoulder(p) ? 'Spallata' : ''
}

function surf(p, { time, dt = 0, x = 0 }) {
  const y = p.y + dt * .185
  const side = limit(p.x + x * dt * .6)
  const lost = Math.abs(side - hands(y)) > .165 ? p.lost + dt : 0
  if (lost > .38 || y >= 1) return { ...p, mode: 'pit', x: side, y: limit(y), last: time }
  const payout = time - p.last >= .5
  return { ...p, x: side, y, lost, last: payout ? time : p.last, move: payout ? { name: 'surf' } : undefined }
}

function walk(p, { x = 0, y = 0, dt = 0, aspect = 1 }) {
  if (p.hold !== undefined) return { ...p } // chi si prepara a caricare resta piantato a terra
  const side = p.x + x * dt * .62 * aspect
  if (p.mode === 'stage') return { ...p, x: stageX(side), y: 0 }
  return { ...p, x: limit(side), y: limit(p.y + y * dt * .62) }
}

// Un solo pogo valido per battito: la raffica produce soprattutto errori.
function pogo(p, time, { index, grade }) {
  if (!grade || index === p.beat) return { ...p, move: { name: 'miss' } }
  return { ...p, beat: index, jump: time, move: { name: 'pogo', grade } }
}

// Rialzare un fan segue la stessa regola del pogo: un tocco valido per battito.
function help(p, time, beat) {
  const next = pogo(p, time, beat)
  return next.move.name === 'miss' ? next : { ...next, jump: p.jump, move: { ...next.move, name: 'help' } }
}

// Wall of death: si tiene premuto e si rilascia sul via.
function brace(p, { time, act, held }) {
  if (p.hold === undefined) return act ? { ...p, hold: time } : p
  if (held) return p
  const grade = gradeOf(time - p.event.go)
  const ready = p.hold <= p.event.go - BRACE && Math.abs(p.x - .5) > SIDE
  const free = { ...p, hold: undefined }
  return grade && ready ? { ...free, mode: 'charge', charge: { from: p.x, start: time, grade } } : free
}

function dash(p, time) {
  const { from, start, grade } = p.charge, k = Math.min(1, (time - start) / DASH)
  const next = { ...p, x: from + (.5 - from) * k * k }
  return k < 1 ? next : { ...next, mode: 'pit', charge: undefined, slam: time, move: { name: 'slam', grade } }
}

function perform(p, label, { time, beat }) {
  switch (label) {
    case 'Rialza': return help(p, time, beat)
    case 'Rilancia': case 'Poga': case 'Spallata': return pogo(p, time, beat)
    case 'Accendi': return { ...p, event: { ...p.event, lit: true } }
    case 'Sali': return { ...p, mode: 'stage', last: time, stageUntil: time + 3, move: { name: 'stage' } }
    case 'Mic Grab': return { ...p, last: time, micAt: time, move: { name: 'mic' } }
    case 'Tuffati': return { ...p, mode: 'dive', last: time, move: { name: 'dive' } }
  }
}

// input.beat: giudizio del battito più vicino. Qui si decidono le mosse, non i punti.
export function step(old, input) {
  const { time, act } = input
  const p = { ...old, move: undefined }
  if (p.mode === 'surf') return surf(p, input)
  if (p.mode === 'charge') return dash(p, time)
  if (p.mode === 'dive') {
    if (time - p.last < .55) return p
    return { ...p, mode: 'surf', x: hands(.14), y: .14, lost: 0, last: time, surfStart: time }
  }
  const next = walk(p, input), label = action(next)
  if (label === 'Carica') return brace(next, input)
  next.hold = undefined
  if (!act || !label || time < p.last + PAUSE) return next
  return perform(next, label, input)
}
