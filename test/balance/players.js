// Giocatori simulati per tarare punti e Carica. sd è l'imprecisione in secondi, skill la probabilità di tentare un evento.
import { start, hands, action } from '../../src/pit.js'
import { play } from '../../src/challenges.js'
import { gig, dice } from '../../src/director.js'
import { pulse } from '../../src/beat.js'
import { shoveBeats } from '../../src/circle.js'
import { strokes, strokeBeats } from '../../src/rowing.js'
import { arrows, LAST } from '../../src/gesture.js'
import { rank } from '../../src/results.js'

const clamp = v => Math.max(-1, Math.min(1, v))
const wobble = (r, sd) => (r() + r() + r() - 1.5) * 2 * sd

function tap(p, t, g, r, m, sd) {
  const beat = Math.floor(pulse(g.beats, t + .3).at)
  if (m.beat !== beat) Object.assign(m, { beat, at: g.beats[beat] + wobble(r, sd), hit: false })
  if (m.hit || !(t >= m.at)) return {}
  m.hit = true
  return { act: true, held: true }
}

function towards(p, x, y) {
  const dx = (x - p.x) * 8, dy = (y - p.y) * 8, n = Math.max(1, Math.hypot(dx, dy))
  return { x: dx / n, y: dy / n }
}

const toStage = p => ({ ...towards(p, .5, 0), y: -1, act: p.y < .05 })
const surf = p => ({ x: clamp((hands(p.y + .03) - p.x) * 10) })

function dodge(p) {
  const { risk } = p
  if (risk?.kind === 'beer' && Math.hypot((risk.x - p.x) / .14, (risk.y - p.y) / .095) < 1.3) return { x: p.x < .5 ? 1 : -1 }
  if (risk?.kind === 'mosher' && Math.abs(risk.y - p.y) < .12) return { y: p.y < .5 ? 1 : -1 }
}

// Il ciclo fra gli eventi: aiuta chi ha bisogno, accende la sala, poi corre al palco.
function cycle(p, t, g, r, m, sd, kind = true) {
  const { surprise } = p, helping = kind && ['surfer', 'fallen'].includes(surprise?.kind)
  if (p.gate && !helping && action(p) !== 'Poga') return { ...toStage(p), ...dodge(p) }
  const near = helping ? towards(p, surprise.x, surprise.y) : {}
  return { ...near, ...(action(p) && action(p) !== 'Sali' ? tap(p, t, g, r, m, sd) : {}), ...dodge(p) }
}

// Cerchio e remata: segue le frecce, tiene il passo e chiude sul battito. sd sposta i colpi e rallenta il passo.
function together(p, t, g, r, m, sd) {
  const { ring, event } = p, first = g.beats.indexOf(event.from), row = event.id === 'rowing'
  const spots = row ? strokeBeats : shoveBeats(event), moves = row ? strokes(event) : event.moves
  if (m.shove?.i !== ring.next) m.shove = { i: ring.next, at: g.beats[first + spots[ring.next]] + wobble(r, sd * 2) }
  if (m.bump?.from !== event.from) m.bump = { from: event.from, at: g.beats[first + LAST] + wobble(r, sd), slow: 1 - sd * (2 + 4 * r()) }
  if (t >= m.shove.at && t < m.shove.at + .3) {
    const [x, y] = arrows[moves[ring.next]]
    return { x, y }
  }
  if (ring.phase === 'bump') return { act: t >= m.bump.at, held: true }
  if (!['run', 'sprint'].includes(ring.phase)) return {}
  const { period } = pulse(g.beats, t)
  m.angle += 2 * Math.PI * m.bump.slow * (row ? 1 : .75 * ring.way) / 60 / period
  return row ? { y: Math.sin(m.angle) } : { x: Math.cos(m.angle), y: Math.sin(m.angle) }
}

function attempt(p, t, e, m) {
  switch (e.id) {
    case 'lighters': return { act: !e.lit }
    case 'wall': return Math.abs(p.x - .5) < .3 ? towards(p, p.x < .5 ? .1 : .9, .5)
      : { act: t > e.go - 2 && p.hold === undefined, held: t < m.release }
    case 'chorus': return { ...towards(p, .65, 0), y: -1, act: p.y < .05 && Math.abs(p.x - .65) < .05 }
    case 'dive': case 'surf': return toStage(p)
  }
}

const follower = (sd, skill) => (p, t, i, g, r, m) => {
  const e = p.event && !p.event.done && !p.event.lost ? p.event : null
  if (e && m.event !== e.from) Object.assign(m, { event: e.from, trying: r() < skill, release: e.go + wobble(r, sd) })
  if (p.mode === 'surf') return surf(p)
  if (p.mode === 'stage') return e?.id === 'chorus' && m.trying ? { x: 1, act: p.x >= .6 } : { act: true }
  if (p.ring) return m.trying ? together(p, t, g, r, m, sd) : {}
  if (p.mode !== 'pit') return {}
  return (e && m.trying && attempt(p, t, e, m)) || cycle(p, t, g, r, m, sd)
}

const masher = (p, t, i, g, r, m) => {
  if (i % 30 === 0) m.angle = r() * 2 * Math.PI
  return { act: i % 6 === 0, held: i % 6 < 3, x: Math.cos(m.angle), y: Math.sin(m.angle) }
}
// Preme a tempo ma non si muove mai: apre il palco e non ci sale.
const metronome = (p, t, i, g, r, m) => tap(p, t, g, r, m, .03)
// Fa bene il ciclo del palco e ignora tutti gli eventi.
const diver = (p, t, i, g, r, m) => p.mode === 'surf' ? surf(p) : p.mode === 'stage' ? { act: true }
  : p.mode === 'pit' ? cycle(p, t, g, r, m, .03, false) : {}
const good = follower(.03, 1)

export const players = {
  fermo: () => ({}),
  raffica: (p, t, i) => ({ act: i % 6 === 0, held: i % 6 < 3 }),
  casuale: masher,
  metronomo: metronome,
  palco: diver,
  medio: follower(.075, .6),
  bravo: good,
  recupero: (p, t, i, g, r, m) => (t < g.end / 2 ? masher : good)(p, t, i, g, r, m)
}

export function match(player, song, seed) {
  const show = gig(song, seed), random = dice(seed + 99), memory = { angle: 0 }
  let p = start()
  for (let i = 0; i < song.duration * 60; i++) {
    const time = i / 60
    const idle = { time, dt: 1 / 60, aspect: 1.4, x: 0, y: 0, act: false, held: false }
    p = play(p, { ...idle, ...players[player](p, time, i, show, random, memory) }, show)
  }
  return { ...p, rank: rank(p.score, song.end).name }
}
