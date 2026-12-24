import { nextBeat, pulse } from './beat.js'
import { LAST, LOOSE, GRACE, worth, ease, entry, fall, keepUp, aim, finish, settle } from './gesture.js'

// Circle pit in 16 battiti: corsa, spinte, sprint e spallata finale. Si corre ruotando l'analogico.
export const oval = { x: .5, y: .5, rx: .33, ry: .235 }
const RUN = 1, SHOVES = 5, SPRINT = 8.5, BUMP = 15
const TURN = 2 * Math.PI
// Quota di ogni parte. Il totale è 165, per riuscire bastano 100.
const share = { run: 40, shove: 50, sprint: 50, bump: 25 }

// Tre frecce di fila nel cerchio difficile, una ogni due battiti in quello facile.
export const shoveBeats = ({ moves }) => moves.length > 2 ? [6, 7, 8] : [6, 8]
export const heading = ({ twist }, n) => twist && n >= SPRINT ? -1 : 1
export const phase = n => n < SHOVES ? 'run' : n < SPRINT ? 'shove' : n < BUMP ? 'sprint' : 'bump'
const pacing = { run: .5, sprint: .65 } // giri dell'analogico per battito

// Velocità del gruppo, in giri di sala ogni sette battiti. Fra due punti cambia in modo graduale.
const speeds = [[0, 0], [1, 1], [5, 1], [6, .55], [8.2, .55], [9.2, 1.5], [15, 1.5], [16, .7], [18, 0]]
export function lap(event, n) {
  let sum = 0
  for (let i = 1; i < speeds.length && speeds[i - 1][0] < n; i++) {
    const [a, from] = speeds[i - 1], [b, full] = speeds[i], end = Math.min(n, b)
    const way = heading(event, a + .4), was = i > 1 ? heading(event, speeds[i - 2][0] + .4) : way
    const v = from * was, w = full * way
    sum += (end - a) * (v + (v + (w - v) * (end - a) / (b - a))) / 2
  }
  return sum * TURN / 7
}

export const beatIn = (event, beats, time) => pulse(beats, time).at - nextBeat(beats, event.from)
export const spot = a => ({ x: oval.x + oval.rx * Math.cos(a), y: oval.y + oval.ry * Math.sin(a) })
const wrap = a => a - TURN * Math.round(a / TURN)

// Chi entra parte dal punto dell'ovale più vicino.
function join(p, n) {
  const at = Math.atan2((p.y - oval.y) / oval.ry, (p.x - oval.x) / oval.rx)
  return { ...entry(p, n), base: at - lap(p.event, n), slip: 0 }
}

// Giri per battito nel verso giusto. Muovere la leva avanti e indietro non conta.
function rotate(ring, { x = 0, y = 0, dt }, period, way) {
  const angle = Math.hypot(x, y) > .5 ? Math.atan2(y, x) : undefined
  const turn = angle === undefined || ring.angle === undefined ? 0 : wrap(angle - ring.angle)
  const clean = Math.abs(turn) < 2.2 ? turn * way : 0
  ring.angle = angle
  ring.spin = dt ? ease(ring.spin, clean / TURN * period / dt, dt, .35) : ring.spin
}

function run(ring, n, step, part) {
  const span = part === 'run' ? SHOVES - RUN : BUMP - SPRINT
  ring.pace = Math.max(0, Math.min(1, ring.spin / pacing[part]))
  if (n >= RUN) ring.score += share[part] * ring.pace * step / span
  return keepUp(ring, n, step)
}

function push(ring, event, n, input, clock) {
  const spots = shoveBeats(event), i = ring.next
  if (i >= spots.length || n < SHOVES - .5) return
  const way = event.moves[i], grade = aim(ring, input, way, input.time - clock(spots[i]))
  if (grade === undefined) return
  ring.score += share.shove * worth(grade) / spots.length
  return grade ? { name: 'shove', grade, way } : fall(ring, n)
}

// Quando si è a terra il gruppo prosegue. Una volta in piedi si recupera il distacco.
function follow(p, ring, n, step, dt) {
  const way = heading(p.event, n), moved = lap(p.event, n) - lap(p.event, n - step)
  if (ring.down) ring.slip += moved
  else ring.slip = ease(ring.slip, ['run', 'sprint'].includes(ring.phase) ? .4 * (1 - ring.pace) * way : 0, dt, .4)
  const to = spot(ring.base + lap(p.event, n) - ring.slip), k = Math.min(1, n - ring.enter)
  return { x: ring.from.x + (to.x - ring.from.x) * k, y: ring.from.y + (to.y - ring.from.y) * k }
}

export function circle(p, input, beats) {
  const { event } = p, { time, dt = 0 } = input, first = nextBeat(beats, event.from)
  const n = beatIn(event, beats, time), { period } = pulse(beats, time), step = dt / period
  const ring = { ...(p.ring ?? join(p, n)), n }, clock = i => beats[first + i]
  const part = phase(n), way = heading(event, n)
  const gap = time - clock(LAST)
  let move, over
  if (ring.way && ring.way !== way) Object.assign(ring, { spin: 0, slow: 0, calm: Math.max(ring.calm, n + GRACE) })
  if (ring.down && n >= ring.down) Object.assign(ring, { down: undefined, spin: .3 })
  Object.assign(ring, { phase: part, way })
  if (!ring.down) rotate(ring, input, period, way)
  // Le spinte arrivate mentre si è a terra sono perse, senza un'altra caduta.
  else while (shoveBeats(event)[ring.next] + LOOSE / period < n) { ring.next++; ring.hits = [...ring.hits, 0] }
  if (part === 'bump') ({ over, move } = finish(ring, n, input.act, gap, share.bump))
  else if (!ring.down) move = push(ring, event, n, input, clock) ?? (part === 'shove' ? undefined : run(ring, n, step, part))
  const next = settle(p, ring, follow(p, ring, n, step, dt), move, over)
  return move?.name === 'bump' ? { ...next, slam: time } : next
}
