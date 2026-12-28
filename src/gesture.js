import { gradeOf, GOOD, nextBeat, pulse } from './beat.js'

// Gesti con l'analogico condivisi da Circle pit e Remata.
export const arrows = [[0, -1], [1, 0], [0, 1], [-1, 0]] // su, destra, giù, sinistra
export const LAST = 16 // entrambi durano 16 battiti e chiudono con un colpo sul pulsante
export const BUMP = LAST - 1
const BUMP_POINTS = 25
const NEAT = .1
export const LOOSE = .2 // il pollice sull'analogico è meno preciso di un tocco
const AIM = Math.cos(50 * Math.PI / 180)
export const DOWN = 1.6 // battiti a terra prima che il gruppo ti rialzi
const SLOW = .3, PATIENCE = 1
export const GRACE = 1.5

export const worth = grade => [0, .7, 1][grade]
export const ease = (from, to, dt, tau) => from + (to - from) * (1 - Math.exp(-dt / tau))
export const entry = (p, n) => ({ enter: n, from: { x: p.x, y: p.y }, spin: 0, pace: 0,
  slow: 0, calm: n + GRACE, next: 0, score: 0, falls: 0 })

export function eventClock(event, beats, time) {
  const first = nextBeat(beats, event.from)
  const { at, period } = pulse(beats, time)
  return { n: at - first, period, timeOf: i => beats[first + i] }
}

export function approach(ring, to, duration) {
  const k = Math.min(1, (ring.n - ring.enter) / duration)
  return { x: ring.from.x + (to.x - ring.from.x) * k, y: ring.from.y + (to.y - ring.from.y) * k }
}

export function fall(ring, n) {
  ring.down = n + DOWN
  ring.calm = ring.down + GRACE
  ring.slow = 0
  ring.falls++
  return { name: 'fall' }
}

// Il gruppo prosegue mentre si è a terra. Si perdono solo le frecce già scadute.
export function recover(ring, beats, period, spin) {
  if (!ring.down) return
  if (ring.n >= ring.down) {
    ring.down = undefined
    ring.spin = spin
    return
  }
  while (beats[ring.next] + LOOSE / period < ring.n) ring.next++
}

// Chi resta indietro per più di un battito cade.
export function keepUp(ring, n, step) {
  ring.slow = ring.pace < SLOW && n > ring.calm ? ring.slow + step : 0
  if (ring.slow > PATIENCE) return fall(ring, n)
}

// Esito di una freccia: si può arrivare in anticipo e tenere la direzione, ma vale solo Buono.
export function aim(ring, { x = 0, y = 0 }, way, gap) {
  const [dx, dy] = arrows[way], force = Math.hypot(x, y), aimed = force > .55 && (x * dx + y * dy) / force > AIM
  const fresh = aimed && !ring.aimed
  let grade
  if (fresh && Math.abs(gap) <= LOOSE) grade = Math.abs(gap) <= NEAT ? 2 : 1
  else if (aimed && gap >= 0 && gap <= LOOSE) grade = 1
  else if (gap > LOOSE) grade = 0
  ring.aimed = grade === undefined && aimed
  if (grade === undefined) return
  ring.next++
  return grade
}

// Un solo tentativo sull'ultimo battito.
export function finish(ring, n, act, gap, share) {
  if (gap > GOOD) return { over: true }
  if (!act || ring.down || n < BUMP + .4) return {}
  const grade = gradeOf(gap)
  ring.score += share * worth(grade)
  return { over: true, move: grade ? { name: 'bump', grade } : { name: 'miss' } }
}

// Aggiorna evento e giocatore. Alla fine si torna liberi nel pit.
export function settle(p, ring, place, gesture, input, lastBeat) {
  const { move, over = false } = ring.phase === 'bump'
    ? finish(ring, ring.n, input.act, input.time - lastBeat, BUMP_POINTS)
    : { move: gesture }
  const { event } = p, value = Math.min(100, ring.score), won = over && value >= event.goal
  const next = { ...p, ...place, move, mode: over ? 'pit' : event.id, ring: over ? undefined : ring,
    event: { ...event, value, falls: ring.falls, done: won, lost: over && !won } }
  if (move?.name === 'bump') {
    if (event.id === 'circle') next.slam = input.time
    else next.leap = next.jump = input.time
  }
  return next
}
