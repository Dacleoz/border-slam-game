import { PUSH, RUN, ROW } from './art.js'
import { beatIn, heading, lap, oval, shoveBeats, spot } from './circle.js'
import { arrows } from './gesture.js'
import { seat, strokeBeats } from './rowing.js'

const TURN = 2 * Math.PI

// Ogni branco ha una corsia e un distacco lungo l'ovale.
const herd = [3, 4, 2, 5, 3, 5].flatMap((count, cluster) =>
  Array.from({ length: count }, (_, rank) => ({ cluster, rank, last: count - 1 })))
  .map((m, i) => ({ ...m, a: .34 + i * .17 + m.cluster * .38, lane: [1.04, .84, 1.17, .93, 1.1][(i * 3 + m.cluster) % 5] }))

// Posti dalla prua alla poppa. Il giocatore occupa il centro della terza fila.
const pairs = [-1.5, -.5, .5, 1.5]
const benches = [[-.5, .5], pairs, [-2, -1, 1, 2], pairs, pairs, pairs]
  .flatMap((row, r) => row.map(u => ({ u, r, x: seat.x + u * .155, y: seat.y + (r - 2) * .128 })))

export const heave = n => n < 1.5 || n > 15.4 ? 0 : n < 11
  ? -Math.cos(Math.PI * n) * (n > 6.5 && n < 10.5 ? .35 : 1) : Math.cos(TURN * (n - 11))
export const boatTilt = (event, n) => strokeBeats.slice(4).reduce((sum, b, i) =>
  sum + arrows[event.moves[i]][0] * Math.exp(-(((n - b) / .5) ** 2)), 0)
export const oarFrame = (lean, before) => ROW + (lean < -.45 ? 0 : lean > .45 ? 2 : lean > before ? 1 : 3)

function rower(event, n, slot) {
  const { u, r, x, y } = benches[slot], localBeat = n - r * .05
  const lean = heave(localBeat), tilt = boatTilt(event, localBeat)
  return {
    x: x + tilt * .05 - (y - .5) * tilt * .1, y: y + lean * .022 + (x - .5) * tilt * .22,
    flip: u > 0, grow: .8 + r * .02, hop: 0, bend: 1 - lean * .06,
    frame: oarFrame(lean, heave(localBeat - .08)), angle: tilt * 17 + Math.sin(n * Math.PI + slot) * 2
  }
}

function racer(slot, base, n, angle, way, push) {
  const m = herd[slot], b = Math.floor(n)
  const shove = (b + m.cluster * 2) % 3 === 0 ? Math.sin((n - b) * Math.PI) : 0
  const rear = m.rank === (way > 0 ? 0 : m.last), side = m.rank % 2 ? 1 : -1
  const near = (m.a + Math.PI) % TURN - Math.PI, hit = Math.abs(near) < .75 ? push : 0
  const a = base + angle + m.a + way * shove * (rear ? .07 : .13) - Math.sign(near) * hit * .16
  const q = spot(a), lane = m.lane + (rear ? 0 : side * .12 * shove), dx = -Math.sin(a) * way
  const stride = Math.floor(Math.abs(angle) * 7 + slot * 1.7) % 4
  return {
    x: .5 + (q.x - .5) * lane, y: oval.y + (q.y - oval.y) * lane,
    flip: hit ? near * Math.sin(a) < 0 : dx < 0, grow: 1 + .16 * (q.y - oval.y) / oval.ry,
    hop: Math.abs(Math.sin(Math.abs(angle) * 11 + slot)) * .07,
    frame: hit > .2 || (rear && shove > .25) ? PUSH : RUN + stride,
    angle: dx * 13 - Math.cos(a) * 9 + (rear ? 0 : side * 17 * shove)
  }
}

// Un battito per tutta la formazione. L'animazione continua anche dopo il colpo finale.
export function formation({ event, ring }, beats, time, base) {
  if (event?.id !== 'circle' && event?.id !== 'rowing') return
  const n = beatIn(event, beats, time)
  if (event.id === 'rowing') return { n, tilt: boatTilt(event, n), member: slot => rower(event, n, slot) }
  const angle = lap(event, n), way = ring?.way ?? heading(event, n)
  const push = Math.max(0, ...shoveBeats(event).map(s => 1 - Math.abs(n - s) / .45))
  return { n, angle, member: slot => racer(slot, base, n, angle, way, push) }
}
