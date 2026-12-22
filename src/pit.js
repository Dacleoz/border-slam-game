// Coordinate relative al pavimento. Il palco è sul bordo y = 0.
export const start = () => ({ mode: 'pit', x: .5, y: .57, score: 0, last: -1 })
export const double = time => time >= 104 && time < 126
export const hands = y => .5 + .215 * Math.sin(8 * y - 1.1)

const limit = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v))
const stageX = x => limit(x, .17, .83)
const actions = { Poga: ['pit', 10], Sali: ['stage', 50], Tuffati: ['dive', 100], 'Mic Grab': ['stage', 100] }
export const micEdge = .6
export const callDuration = 12
export const choruses = [84, 128]
const mics = [[104, 126], ...choruses.map(at => [at, at + callDuration])]
// Un Mic Grab per finestra: breakdown e ritornelli.
export const micLive = (p, time) => mics.some(([from, to]) => time >= from && time < to && !(p.micAt >= from))

export function action(p, time) {
  if (p.mode === 'stage') return micLive(p, time) && p.x >= micEdge ? 'Mic Grab' : 'Tuffati'
  if (p.mode !== 'pit') return ''
  return p.y < .08 && stageX(p.x) === p.x ? 'Sali' : 'Poga'
}

function surf(p, time, dt, x, gain) {
  const y = p.y + dt * .185
  const side = limit(p.x + x * dt * .6)
  const lost = Math.abs(side - hands(y)) > .165 ? p.lost + dt : 0
  if (lost > .38 || y >= 1)
    return { ...p, mode: 'pit', x: side, y: limit(y), last: time }
  const payout = time - p.last >= .5
  return { ...p, x: side, y, lost, last: payout ? time : p.last,
    score: p.score + (payout ? 20 * gain : 0) }
}

function walk(p, { x = 0, y = 0, dt = 0, aspect = 1 }) {
  const side = p.x + x * dt * .62 * aspect
  if (p.mode === 'stage') return { ...p, x: stageX(side), y: 0 }
  return { ...p, x: limit(side), y: limit(p.y + y * dt * .62) }
}

function perform(p, time, gain) {
  const label = action(p, time)
  const [mode, points] = actions[label]
  if (label === 'Sali') p.stageUntil = time + 3
  if (label === 'Mic Grab') p.micAt = time
  return { ...p, mode, score: p.score + gain * points, last: time }
}

export function step(p, input) {
  const { time, act } = input
  const gain = double(time) ? 2 : 1
  if (p.mode === 'surf') return surf(p, time, input.dt ?? 0, input.x ?? 0, gain)
  if (p.mode === 'dive') {
    if (time - p.last < .55) return p
    return { ...p, mode: 'surf', x: hands(.14), y: .14, lost: 0, last: time, surfStart: time }
  }
  const next = walk(p, input)
  if (!act || time < p.last + .38) return next
  return perform(next, time, gain)
}
