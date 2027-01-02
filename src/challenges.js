import { step, activeEvent, open, aloft, LATE } from './pit.js'
import { judge, nextBeat } from './beat.js'
import { circle } from './circle.js'
import { rowing } from './rowing.js'
import { kinds, INTRO } from './director.js'
import { surpriseAfter } from './surprises.js'
import { cold, light, allLit } from './zones.js'
import { level, worth, fuelFor, hypeAfter, deeds, EVENT } from './hype.js'

// Eventi di gruppo: si entra da soli e si gioca con l'analogico.
const shared = { circle, rowing }

function progress(event, next, { time, dt = 0, x, y }) {
  const { value } = event, pit = next.mode === 'pit', name = next.move?.name
  switch (event.id) {
    case 'pogo': case 'finale': return value + Number(name === 'pogo')
    case 'dive': return Number(name === 'dive')
    case 'surf': return next.mode === 'surf' ? time - next.surfStart : 0
    case 'chorus': return Number(name === 'mic')
    case 'wall': return Number(name === 'slam')
    case 'lighters': return value + (pit && event.lit && !x && !y ? dt : 0)
  }
}

// L'evento rimandato riparte dal battito in corso, con la stessa durata. L'Ultimo giro finisce comunque con il brano.
function postpone(slot, time, beats) {
  const first = beats.indexOf(slot.from), shift = nextBeat(beats, time + 1e-6) - 1 - first
  if (first < 0 || shift < 1) return slot
  const from = beats[first + shift]
  return { ...slot, from, to: slot.id === 'finale' ? slot.to : slot.to + from - slot.from,
    go: slot.go && beats[beats.indexOf(slot.go) + shift] }
}

// Un evento inizia solo se il giocatore è tornato giù e quello prima è finito.
function eventNow(next, time, { plan, beats }) {
  if (next.event && time >= next.event.from && time < next.event.to) return next.event
  const slot = plan.find(e => time >= e.from && time < e.to && e.from > (next.served ?? -1))
  if (!slot || aloft(next)) return
  next.served = slot.from
  return { ...kinds[slot.id], ...postpone(slot, time, beats), value: 0, done: false }
}

function eventAfter(next, input, show) {
  const event = eventNow(next, input.time, show)
  if (!event || event.done || event.lost || event.id in shared) return event // cerchio e remata si valutano da soli
  const value = progress(event, next, input)
  return { ...event, value, done: value >= event.goal }
}

// La security vale solo sul palco, gli altri imprevisti solo nel pit.
function danger(p, time) {
  if (p.mode === 'pit') return p.surprise
  if (p.mode !== 'stage') return
  const wait = p.stageUntil - time
  return { kind: 'security', wait, hit: wait <= 0, cost: 50 }
}

const recovery = { beer: .7, mosher: .3, security: .9, wall: 1, surfer: .8 }

function impact(p, time, { kind, cost, dir }) {
  p.loss = Math.min(p.score, cost)
  p.score -= p.loss
  p.risk = p.surprise = p.hold = undefined
  p.mode = 'recover'
  // La scena anima il tragitto dal punto di impatto a quello di arrivo.
  p.reaction = { kind, dir, x: p.x, y: p.y, start: time, duration: recovery[kind] }
  if (kind === 'mosher') p.x = Math.min(1, Math.max(0, p.x + dir * .16))
  if (kind === 'security') p.y = .3
}

// Chi hai rialzato si mette in mezzo al posto tuo. Security e muro sono troppo anche per la crew.
function struck(p, time) {
  const { risk } = p
  if (risk.kind === 'security' || !p.crew) return impact(p, time, risk)
  p.crew--
  p.saved = { kind: risk.kind, dir: risk.dir ?? 1, time }
  p.risk = p.surprise = undefined
}

function advance(p, input, show) {
  // Sul limite dei tre secondi la presa precede qualunque azione.
  if (p.mode === 'stage' && input.time >= p.stageUntil) return { ...p, move: undefined }
  if (p.mode === 'recover') {
    if (input.time < p.reaction.start + p.reaction.duration) return { ...p, move: undefined }
    p = { ...p, mode: 'pit', reaction: undefined, last: 0 }
  }
  const group = shared[p.mode === 'pit' ? activeEvent(p) : p.mode]
  return group ? group(p, input, show.beats) : step(p, input)
}

function statsAfter({ stats }, move, ended, done) {
  const next = { ...stats, ignored: stats.ignored + Number(done.includes('ignored')) }
  const name = move?.name
  if (name === 'miss') next.miss++
  if (['miss', 'fall', 'clash'].includes(name)) next.streak = 0
  if (['pogo', 'help', 'shove', 'bump'].includes(name)) {
    next[move.grade === 2 ? 'perfect' : 'good']++
    next.streak++
    next.best = Math.max(next.best, next.streak)
  }
  if (ended) {
    const result = ended.won ? 'won' : 'lost'
    next[result] = [...stats[result], ended.id]
  }
  return next
}

// Esito dell'evento nel fotogramma in cui si decide: riuscito, travolto dal muro o tempo scaduto.
function outcome(before, next, time) {
  const { event } = next
  if (event?.done && !(before?.from === event.from && before.done)) return { id: event.id, won: true, time }
  if (event?.lost && !before.lost) return { id: event.id, won: false, time }
  if (before && before.from !== event?.from && !before.done && !before.lost) return { id: before.id, won: false, time }
}

// Ogni pogo a tempo accende un settore, sala accesa vuol dire palco aperto. Il giro sulle mani la spegne.
function crowd(p, next, { time, deed, won }) {
  if (p.mode === 'surf' && next.mode !== 'surf') {
    if (p.gate) Object.assign(next, { gate: false, zones: cold() })
    return next.y >= 1 && 'ride'
  }
  if (p.gate || next.gate) return
  if (won === 'pogo') next.zones = p.zones.map(() => 1)
  else {
    const amount = zoneChange(p.mode, next.move, deed, time)
    if (amount) next.zones = light(p.zones, next, amount)
  }
  if (!allLit(next.zones)) return
  next.gate = true
  return 'gate'
}

function zoneChange(mode, move, deed, time) {
  if (deed === 'catch' || deed === 'rescue') return 2
  if (mode !== 'pit') return 0
  if (move?.name === 'pogo') return move.grade / 2
  return move?.name === 'miss' && time >= INTRO ? -1 : 0
}

function wallImpact(next, time) {
  if (open(next, 'wall') && next.mode !== 'charge' && time > next.event.go + LATE) {
    next.event = { ...next.event, lost: true }
    if (next.mode === 'pit') impact(next, time, { kind: 'wall', cost: 50, dir: next.x < .5 ? -1 : 1 })
  }
}

// Solo pogo e palco aperto: niente eventi, salvataggi o surf in questo fotogramma.
const tame = (next, ended, done) => !ended?.won && done.every(d => d === 'gate') &&
  (!next.move || next.move.name === 'pogo')

// input: { time, dt, x, y, act, held, aspect }. show: { beats, plan, surprises } preparato da director.gig.
export function play(p, input, show) {
  const { time, dt = 0 } = input
  const next = advance(p, { ...input, beat: input.act ? judge(show.beats, time) : undefined }, show)
  const multiplier = level(p.hype) + 1
  next.event = eventAfter(next, input, show)
  next.loss = null
  next.gain = next.move ? worth(next.move) * multiplier : 0
  wallImpact(next, time)
  const crushed = next.loss !== null
  const ended = outcome(p.event, next, time)
  if (ended) next.outcome = ended
  // Ogni caduta in un evento di gruppo toglie un quarto del premio, fino alla metà.
  const clean = Math.max(.5, 1 - .25 * (next.event?.falls ?? 0))
  next.prize = ended?.won ? Math.round(EVENT * multiplier * clean) : 0
  const { surprise, deed } = surpriseAfter(next, input, show)
  next.surprise = surprise
  const done = [deed, crowd(p, next, { time, deed, won: ended?.won && ended.id })].filter(Boolean)
  next.deeds = done.map(name => ({ name, gain: deeds[name].points * multiplier }))
  if (deed === 'rescue') next.crew = Math.min(3, next.crew + 1)
  next.score += next.gain + next.prize + next.deeds.reduce((sum, d) => sum + d.gain, 0)
  next.risk = danger(next, time)
  if (next.risk?.hit) struck(next, time)
  next.stats = statsAfter(p, next.move, ended, done)
  const { up, down } = fuelFor(next, { move: next.move, won: ended?.won, lost: ended && !ended.won,
    done, hit: next.loss !== null && !crushed })
  if (up) next.fed = time
  next.hype = hypeAfter(p.hype, { up, down, dt, intro: time < INTRO,
    idle: time - next.fed > 3, calm: next.event?.calm, tame: tame(next, ended, done) })
  return next
}
