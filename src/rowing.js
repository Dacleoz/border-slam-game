import { nextBeat, pulse } from './beat.js'
import { LAST, LOOSE, worth, ease, entry, fall, keepUp, aim, finish, settle } from './gesture.js'

// Remata in 16 battiti: seduti, remata lenta, onde, remata veloce e salto finale.
export const seat = { x: .5, y: .5 }
const WAVES = 7, SPRINT = 11, BUMP = 15
export const strokeBeats = [3, 4, 5, 6, 8, 10]
const SLOW_STROKES = 4
// Quota di ogni parte. Il totale è 165, per riuscire bastano 100.
const share = { row: 40, wave: 45, sprint: 55, bump: 25 }
const PULL = 1.7 // mezze remate per battito nella parte veloce
const MEMORY = .6
const OVERBOARD = 3 // errori di fila prima di finire in mare

// Giù e su, poi le onde: i lati li sceglie la regia.
export const strokes = ({ moves }) => [2, 0, 2, 0, ...moves]
export const stage = n => n < 2 ? 'sit' : n < WAVES ? 'row' : n < SPRINT ? 'wave' : n < BUMP ? 'sprint' : 'bump'

// Mezze remate per battito: conta solo il passaggio da un estremo all'altro.
function pull(ring, { x = 0, y = 0, dt = 0 }, period) {
  const side = Math.abs(y) > .45 && Math.abs(y) > Math.abs(x) ? Math.sign(y) : 0
  const swapped = side && ring.side && side !== ring.side
  ring.spin = ease(ring.spin, 0, dt, MEMORY) + (swapped ? period / MEMORY : 0)
  if (swapped) ring.pulls = (ring.pulls ?? 0) + 1
  ring.side = side || ring.side
}

function stroke(ring, event, n, input, clock) {
  const i = ring.next
  if (i >= strokeBeats.length || n < strokeBeats[i] - 1) return
  const way = strokes(event)[i], grade = aim(ring, input, way, input.time - clock(strokeBeats[i]))
  if (grade === undefined) return
  ring.score += i < SLOW_STROKES ? share.row * worth(grade) / SLOW_STROKES
    : share.wave * worth(grade) / (strokeBeats.length - SLOW_STROKES)
  ring.errors = grade ? 0 : (ring.errors ?? 0) + 1
  if (grade) return { name: 'shove', grade, way }
  if (ring.errors < OVERBOARD) return { name: 'clash', way }
  ring.errors = 0
  return fall(ring, n)
}

function sprint(ring, n, step) {
  ring.pace = Math.min(1, ring.spin / PULL)
  ring.score += share.sprint * ring.pace * step / (BUMP - SPRINT)
  return keepUp(ring, n, step)
}

export function rowing(p, input, beats) {
  const { event } = p, { time, dt = 0 } = input, first = nextBeat(beats, event.from)
  const { at, period } = pulse(beats, time), n = at - first, part = stage(n), clock = i => beats[first + i]
  const ring = { ...(p.ring ?? entry(p, n)), n, phase: part }
  let move, over
  if (ring.phase === 'sprint' && p.ring?.phase !== 'sprint') ring.calm = Math.max(ring.calm, n + 1.5)
  if (ring.down && n >= ring.down) Object.assign(ring, { down: undefined, spin: PULL / 2 })
  // I colpi arrivati mentre si è in mare sono persi.
  if (ring.down) while (strokeBeats[ring.next] + LOOSE / period < n) { ring.next++; ring.hits = [...ring.hits, 0] }
  else pull(ring, input, period)
  if (part === 'bump') ({ over, move } = finish(ring, n, input.act, time - clock(LAST), share.bump))
  else if (!ring.down) move = part === 'sprint' ? sprint(ring, n, dt / period) : stroke(ring, event, n, input, clock)
  const k = Math.min(1, (n - ring.enter) / 1.5)
  const place = { x: ring.from.x + (seat.x - ring.from.x) * k, y: ring.from.y + (seat.y - ring.from.y) * k }
  const next = settle(p, ring, place, move, over)
  return move?.name === 'bump' ? { ...next, leap: time, jump: time } : next
}
