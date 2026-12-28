import { LAST, BUMP, GRACE, worth, ease, entry, fall, keepUp, aim, recover, approach, eventClock, settle } from './gesture.js'

// Remata in 16 battiti: seduti, remata lenta, onde, remata veloce e salto finale.
export const seat = { x: .5, y: .5 }
const WAVES = 7, SPRINT = 11
export const strokeBeats = [3, 4, 5, 6, 8, 10]
const SLOW_STROKES = 4
// Quota di ogni parte. Il totale è 165, per riuscire bastano 100.
const share = { row: 40, wave: 45, sprint: 55 }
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
  const { event } = p, { time, dt = 0 } = input
  const { n, period, timeOf } = eventClock(event, beats, time), part = stage(n)
  const ring = { ...(p.ring ?? entry(p, n)), n, phase: part }
  let move
  if (part === 'sprint' && p.ring?.phase !== 'sprint') ring.calm = Math.max(ring.calm, n + GRACE)
  recover(ring, strokeBeats, period, PULL / 2)
  if (!ring.down) {
    pull(ring, input, period)
    if (part === 'sprint') move = sprint(ring, n, dt / period)
    else if (part !== 'bump') move = stroke(ring, event, n, input, timeOf)
  }
  return settle(p, ring, approach(ring, seat, 1.5), move, input, timeOf(LAST))
}
