import { aloft } from './pit.js'
import { nextBeat, GOOD } from './beat.js'

// Imprevisti del pit, uno alla volta. La posizione si fissa al momento dell'avviso.
export const spill = { rx: .14, ry: .095 }
export const reach = { rx: .15, ry: .1 } // quanto bisogna essere vicini a surfer e fan a terra
const LANE = .095, SPEED = .7, SHOULDER = .22, RUNUP = 1.9 // secondi fra l'avviso e l'arrivo del mosher
export const HELP = 2
const FLOOR_TIME = 5

const inside = (a, b, { rx, ry }) => Math.hypot((a.x - b.x) / rx, (a.y - b.y) / ry) <= 1
export const under = (p, kind) => p.surprise?.kind === kind && inside(p.surprise, p, reach)

const limit = (v, min, max) => Math.max(min, Math.min(max, v))

// Punto d'arrivo a pochi passi dal giocatore, mai già sotto i suoi piedi né sotto i comandi.
function landing(p, turn) {
  const from = p.mode === 'pit' ? p : { x: .5, y: .5 }
  const spot = a => ({ x: limit(from.x + .34 * Math.cos(a), .12, .88), y: limit(from.y + .26 * Math.sin(a), .22, .68) })
  const options = [0, .25, .5, .75].map(n => spot((turn + n) * 2 * Math.PI))
  return options.find(o => !inside(o, from, { rx: .22, ry: .15 })) ?? options[0]
}

function begin({ kind, from: planned, dir, turn }, p, time, { beats }) {
  // Chi era in attesa parte adesso: i tempi si contano da qui.
  const from = time - planned < .5 ? planned : time
  if (kind === 'beer') return { kind, from, x: p.x, y: p.y, cost: 20 }
  // Il mosher arriva sul battito nel punto in cui si trovava il giocatore.
  if (kind === 'mosher') return { kind, from, dir, target: p.x, y: p.y, x: dir > 0 ? -.08 : 1.08, go: beats[nextBeat(beats, from + RUNUP)], cost: 30 }
  if (kind === 'fallen') return { kind, from, ...landing(p, turn), until: from + FLOOR_TIME + .5, help: 0 }
  return { kind, from, ...landing(p, turn), go: beats[nextBeat(beats, from + 2.2)], dir: turn < .5 ? 1 : -1, cost: 20 }
}

function beer(s, p, { time }) {
  const age = time - s.from - 1.5
  if (age >= 4) return {}
  return { surprise: { ...s, wait: Math.max(0, -age), hit: age >= 0 && p.mode === 'pit' && inside(s, p, spill) } }
}

function mosher(s, p, { time }) {
  // Sul battito è a un passo dal bersaglio: chi poga Perfetto lo respinge, gli altri vengono colpiti subito dopo.
  const x = s.target + s.dir * ((time - s.go) * SPEED - .15)
  if ((x - .5) * s.dir > .6) return {}
  const wait = Math.max(0, ((-.08 - .5) - (x - .5) * s.dir) / SPEED)
  const near = p.mode === 'pit' && !wait && Math.abs(p.y - s.y) < LANE, gap = Math.abs(p.x - x)
  if (near && gap < SHOULDER && p.move?.name === 'pogo' && p.move.grade === 2) return { deed: 'parry' }
  return { surprise: { ...s, x, wait, hit: near && gap < .09 } }
}

function surfer(s, p, { time }) {
  const close = p.mode === 'pit' && inside(s, p, reach)
  if (close && p.move?.name === 'pogo' && Math.abs(time - s.go) <= GOOD) return { deed: 'catch' }
  if (time <= s.go + GOOD) return { surprise: { ...s, wait: Math.max(0, s.go - time) } }
  if (close) return { surprise: { ...s, wait: 0, hit: true } }
  return { surprise: { kind: 'fallen', from: s.from, x: s.x, y: s.y, until: time + FLOOR_TIME, help: 0 } }
}

function fallen(s, p, { time }) {
  const help = s.help + Number(p.move?.name === 'help')
  if (help >= HELP) return { deed: 'rescue' }
  return time >= s.until ? { deed: 'ignored' } : { surprise: { ...s, help, wait: s.until - time } }
}

const rules = { beer, mosher, surfer, fallen }

// Birra e mosher saltano il turno se non è il momento. Chi va aiutato aspetta, anche fino alla pausa dopo:
// accende la sala, quindi arriva con il palco ancora chiuso e se c'è il tempo di rialzarlo prima dell'evento.
const HELPABLE = 6
const helpable = ({ kind }) => ['surfer', 'fallen'].includes(kind)
function due(p, time, { surprises = [], plan }) {
  const next = plan.find(e => e.from > (p.served ?? -1))
  const calm = !p.event && !p.gate && !(next && time + HELPABLE > next.from)
  return surprises.find(s => time >= s.from && (helpable(s)
    ? calm && s.from > (p.helped ?? -1) : time < s.from + .5 && s.from > (p.met ?? -1)))
}

// Restituisce l'imprevisto aggiornato e l'eventuale esito.
export function surpriseAfter(p, input, show) {
  const { time } = input, { event } = p
  let { surprise } = p
  // Sul palco e sulle mani si pensa solo al tuffo: nel pit non arriva e non resta niente.
  if (aloft(p)) return {}
  // L'inizio di un evento cancella ciò che era in corso, senza penalità.
  if (surprise && (event?.calm || (event && ['surfer', 'fallen'].includes(surprise.kind)))) surprise = undefined
  if (!surprise) {
    if (p.mode !== 'pit' || event?.calm) return {}
    const slot = due(p, time, show)
    if (!slot) return {}
    p[helpable(slot) ? 'helped' : 'met'] = slot.from
    surprise = begin(slot, p, time, show)
  }
  return rules[surprise.kind](surprise, p, input)
}
