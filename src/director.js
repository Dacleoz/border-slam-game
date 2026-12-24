import { beatsOf, nextBeat } from './beat.js'
import { LAST } from './gesture.js'

export const INTRO = 12, FINALE = 24
const LENGTH = 12
export const READY = 6 // secondi per scegliere il lato nel Wall of death

// calm: niente birra e mosher durante l'evento. easy: adatto ad aprire la partita.
export const kinds = {
  circle: { title: 'Circle pit!', task: 'Corri con il gruppo', goal: 100, unit: '%', calm: true, easy: true },
  rowing: { title: 'Remata!', task: 'Tutti a remare', goal: 100, unit: '%', calm: true, easy: true },
  pogo: { title: 'Tutti nel pit!', task: 'Poga a tempo', goal: 6 },
  lighters: { title: 'Accendini!', task: 'Accendi e stai fermo', goal: 5, unit: 's', calm: true, easy: true },
  wall: { title: 'Wall of death!', task: 'Scegli un lato', goal: 1, calm: true },
  chorus: { title: 'Coro!', task: 'Sali e prendi il microfono', goal: 1 },
  dive: { title: 'Stage dive!', task: 'Sali e tuffati', goal: 1 },
  surf: { title: 'Mani in alto!', task: 'Crowd surfing', goal: 2, unit: 's' },
  finale: { title: 'Ultimo giro!', task: 'Poga a tempo', goal: 12 }
}

// Generatore ripetibile: lo stesso seme produce la stessa scaletta.
export function dice(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Frecce delle spinte: mai due uguali di fila, così ogni spinta chiede un gesto nuovo.
function shoves(count, random) {
  const list = [Math.floor(random() * 4)]
  while (list.length < count) list.push((list.at(-1) + 1 + Math.floor(random() * 3)) % 4)
  return list
}

function place(id, first, beats, { random, twist }) {
  const from = beats[first]
  // Il secondo Circle pit ha una spinta in più e a metà inverte il verso.
  if (id === 'circle') return { id, from, to: beats[first + LAST] + .9, twist, moves: shoves(twist ? 3 : 2, random) }
  // Due onde, una per lato.
  if (id === 'rowing') return { id, from, to: beats[first + LAST] + .9, moves: random() < .5 ? [3, 1] : [1, 3] }
  if (id !== 'wall') return { id, from, to: from + LENGTH }
  // Il via cade su un battito, dopo il tempo per scegliere il lato e prepararsi.
  const go = nextBeat(beats, from + READY)
  return { id, from, go: beats[go], to: beats[go] + 1.6 }
}

// Birra e mosher si alternano ogni 9 secondi, fuori dagli eventi calmi e dalle pause già occupate.
const SPACING = 9, FITS = 4
function hazards(plan, busy, end) {
  const closed = [...plan.filter(e => kinds[e.id].calm), ...busy].map(({ from, to }) => ({ from, to }))
  const list = []
  let at = INTRO
  while (at + FITS < end) {
    const wall = closed.find(c => at < c.to && at + FITS > c.from)
    if (wall) { at = wall.to + .3; continue }
    list.push({ kind: list.length % 2 ? 'mosher' : 'beer', from: at, dir: list.length % 4 === 1 ? 1 : -1 })
    at += SPACING
  }
  return list
}

// Surfer e fan a terra si alternano, uno per ogni pausa lunga: accendono due settori a chi risponde.
const ROOM = 11
function choices(plan, random) {
  const list = [], first = random() < .5 ? 0 : 1
  plan.slice(1).forEach((next, i) => {
    const { to } = plan[i]
    if (next.from - to < ROOM) return
    list.push({ kind: (list.length + first) % 2 ? 'fallen' : 'surfer', from: to + .4, to: to + 6.5, turn: random() })
  })
  return list
}

// Prima degli eventi con un gesto nuovo c'è il tempo di aprire il palco e fare il giro sulle mani.
const LONG = 12.5, SHORT = 4.5
const STAGE = ['pogo', 'dive', 'surf'] // chiedono pogo o palco, quindi basta una pausa breve
const pause = id => STAGE.includes(id) || id === 'finale' ? SHORT : LONG

function shuffle(list, random) {
  const next = [...list]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]]
  }
  return next
}

// Apertura facile e diversa dal pogo, che si è appena fatto. Muro mai all'inizio, i due cerchi lontani, mai due eventi da palco di fila.
function playable(list) {
  const rounds = list.flatMap((id, i) => id === 'circle' ? [i] : [])
  return (kinds[list[0]].easy || list.length < 2) && (list.length < 3 || list.indexOf('wall') > 1) &&
    (rounds.length < 2 || (rounds[1] - rounds[0] > 1 && rounds[1] >= list.length / 2)) &&
    list.at(-1) !== 'pogo' && list.every((id, i) => !STAGE.includes(id) || !STAGE.includes(list[i - 1]))
}

function order(list, random) {
  for (let i = 0; i < 300; i++) {
    const next = shuffle(list, random)
    if (playable(next)) return next
  }
  return list
}

// Muro, Remata e Circle pit ci sono sempre se il brano lo permette. Gli altri ruotano da una partita all'altra.
function casting(room, length, random) {
  const [still, other] = shuffle(['lighters', 'chorus'], random), [a, b, c] = shuffle(STAGE, random)
  const cost = list => list.reduce((sum, id, i) => sum + length(id) + (i ? pause(id) : 0), SHORT)
  const list = []
  for (const id of ['wall', 'rowing', 'circle', 'circle', still, a, b, other, c]) {
    if (cost([...list, id]) <= room) list.push(id)
    else if (list.length) break
  }
  return { list: order(list, random), spare: room - cost(list) }
}

export const FIRST = 20 // il primo giro sul palco si fa con calma
export function schedule({ beats, end }, seed) {
  const random = dice(seed), plan = []
  const closing = beats[Math.max(0, nextBeat(beats, end - FINALE) - 1)]
  const group = beats[LAST + 1] - beats[0] + .9, spans = { circle: group, rowing: group, wall: READY + 2.5 }
  const { list, spare } = casting(closing - FIRST, id => (spans[id] ?? LENGTH) + beats[1] - beats[0], random)
  const long = Math.max(1, list.slice(1).filter(id => pause(id) === LONG).length)
  let at = FIRST
  list.forEach((id, i) => {
    if (i) at += pause(id) + (pause(id) === LONG ? Math.max(0, spare) / long : 0)
    const event = place(id, nextBeat(beats, at), beats, { random, twist: id === 'circle' && list.indexOf(id) < i })
    plan.push(event)
    at = event.to
  })
  plan.push({ id: 'finale', from: closing, to: end - .5 })
  const special = choices(plan, random)
  const surprises = [...hazards(plan, special, end), ...special].sort((a, b) => a.from - b.from)
  return { plan, surprises }
}

// Tutto ciò che serve a una partita: brano, battiti e scaletta.
export function gig(song, seed) {
  const beats = beatsOf(song)
  return { ...song, beats, ...schedule({ beats, end: song.end }, seed) }
}
