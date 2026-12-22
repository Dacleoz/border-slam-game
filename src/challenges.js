import { step, double, choruses, callDuration } from './pit.js'

export const bonusAt = time => double(time) ? 200 : 100
export const wallGo = 6
export const ring = { rx: .13, ry: .11 }
export const orbit = time => ({ x: .5 + .25 * Math.cos(.9 * time), y: .55 + .2 * Math.sin(.9 * time) })
// I rituali calm fermano i pericoli del pit.
const calls = [
  { at: 18, title: 'Circle pit!', task: 'Resta nel cerchio', goal: 6, unit: 's', calm: true },
  { at: 42, title: 'Tutti nel pit!', task: 'Poga', goal: 5 },
  { at: 66, title: 'Wall of death!', task: 'Carica al centro', goal: 1, calm: true },
  ...choruses.map(at => ({ at, title: 'Coro!', task: 'Mic Grab', goal: 1 })),
  { at: 104, title: 'Stage dive!', task: 'Tuffati', goal: 1 },
  { at: 147, title: 'Mani in alto!', task: 'Surf', goal: 2, unit: 's' },
  { at: 168, title: 'Accendini!', task: 'Stai fermo', goal: 5, unit: 's' },
  { at: 190, title: 'Ultimo giro!', task: 'Combo', goal: 1 }
]

// Le azioni già premiate da step identificano la mossa riuscita.
function comboAfter(p, move, mode, time) {
  const { combo } = p
  const landed = p.mode === 'surf' && mode === 'pit'
  if (move === 'pit') return { until: time + 6, rides: 0 }
  if (!combo || landed || time > combo.until) return
  if (move === 'surf') return { ...combo, rides: combo.rides + 1 }
  return combo
}

const inRing = (p, time) => {
  const o = orbit(time)
  return Math.hypot((p.x - o.x) / ring.rx, (p.y - o.y) / ring.ry) <= 1
}

// Al via si parte da un lato (0,5) e si arriva al centro (1).
function wall(call, count, p, time) {
  const go = time - call.at - wallGo, side = Math.abs(p.x - .5)
  if (go < 0 || go > 2.5) return count
  if (side > .25) return .5
  return count && side < .08 ? 1 : count
}

function progress(call, count, move, next, { time, dt = 0, x, y }) {
  const pit = next.mode === 'pit'
  switch (call.task) {
    case 'Poga': return count + Number(move === 'pit')
    case 'Tuffati': return Number(move === 'dive')
    case 'Surf': return next.mode === 'surf' ? time - Math.max(call.at, next.surfStart) : 0
    case 'Combo': return Number(next.comboWon)
    case 'Mic Grab': return Number(next.micAt === time)
    case 'Resta nel cerchio': return count + (pit && inRing(next, time) ? dt : 0)
    case 'Carica al centro': return pit ? wall(call, count, next, time) : count
    case 'Stai fermo': return count + (pit && !x && !y ? dt : 0)
  }
}

function eventAfter(previous, move, next, input) {
  const { time } = input
  const call = calls.find(c => time >= c.at && time < c.at + callDuration)
  if (!call) return
  const active = previous?.at === call.at
  if (active && previous.done) return previous
  const value = progress(call, active ? previous.value : 0, move, next, input)
  return { ...call, value, done: value >= call.goal }
}

// Un solo pericolo alla volta. La posizione si fissa al momento dell'avviso.
export const spill = { rx: .14, ry: .095 }

function beer(old, p, age) {
  if (age >= 4) return
  const wait = Math.max(0, -age)
  const inside = Math.hypot((old.x - p.x) / spill.rx, (old.y - p.y) / spill.ry) <= 1
  return { ...old, wait, hit: !wait && inside, cost: 20 }
}

function charge(old, p, age) {
  if (age >= 2) return
  const wait = Math.max(0, -age)
  const x = .5 + old.dir * (Math.max(0, age) - 1) * .58
  const contact = !wait && Math.abs(p.x - x) < .09 && Math.abs(p.y - old.y) < .095
  return { ...old, x, wait, hit: contact, cost: 30 }
}

function floorRisk(old, p, time) {
  const elapsed = time - 5
  if (elapsed < 0) return
  const round = Math.floor(elapsed / 9), age = elapsed % 9
  if (old?.round !== round) {
    if (age > .5) return // il rientro nel pit deve lasciare tempo per schivare
    old = { round, kind: round % 2 ? 'mosher' : 'beer', x: p.x, y: p.y, dir: round % 4 === 1 ? 1 : -1 }
  }
  const risk = old.kind === 'beer' ? beer : charge
  return risk(old, p, age - 1.5)
}

function danger(p, time) {
  if (p.mode === 'pit' && !p.event?.calm) return floorRisk(p.risk, p, time)
  if (p.mode === 'stage') {
    const wait = p.stageUntil - time
    return { kind: 'security', wait, hit: wait <= 0, cost: 50 }
  }
}

const recovery = { beer: .7, mosher: .3, security: .9 }

function impact(p, time) {
  const { kind, cost, dir } = p.risk
  p.loss = Math.min(p.score, cost)
  p.score -= p.loss
  p.combo = p.risk = undefined
  p.mode = 'recover'
  // La scena anima il tragitto dal punto di impatto a quello di arrivo.
  p.reaction = { kind, dir, x: p.x, y: p.y, start: time, duration: recovery[kind] }
  if (kind === 'mosher') p.x = Math.min(1, Math.max(0, p.x + dir * .16))
  if (kind === 'security') p.y = .3
}

function advance(p, input) {
  // Sul limite dei tre secondi la presa precede qualunque azione.
  if (p.mode === 'stage' && input.time >= p.stageUntil) return p
  if (p.mode === 'recover') {
    if (input.time < p.reaction.start + p.reaction.duration) return p
    p = { ...p, mode: 'pit', reaction: undefined, last: 0 }
  }
  return step(p, input)
}

function rewards(p, next, input) {
  const { time } = input
  next.gain = next.score - p.score
  const move = next.gain && next.mode
  next.combo = comboAfter(p, move, next.mode, time)
  next.comboWon = next.combo?.rides === 3
  if (next.comboWon) next.combo = undefined
  next.event = eventAfter(p.event, move, next, input)
  const bonus = bonusAt(time)
  if (next.comboWon) next.score += bonus
  if (next.event !== p.event && next.event?.done) next.score += bonus
}

export function play(p, input) {
  const { time } = input
  const next = { ...advance(p, input) }
  rewards(p, next, input)
  next.risk = danger(next, time)
  next.loss = null
  if (next.risk?.hit) impact(next, time)
  return next
}
