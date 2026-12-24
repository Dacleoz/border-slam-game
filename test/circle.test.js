import test from 'node:test'
import assert from 'node:assert/strict'
import { start, action } from '../src/pit.js'
import { play } from '../src/challenges.js'
import { shoveBeats, phase, heading, lap, spot } from '../src/circle.js'
import { arrows, LAST } from '../src/gesture.js'

// Un battito al secondo. L'evento parte al battito 20.
const beats = Array.from({ length: 80 }, (_, i) => i)
const FROM = 20, DT = 1 / 60
const gig = extra => ({ beats, plan: [{ id: 'circle', from: FROM, to: FROM + LAST + .9, moves: [1, 3], ...extra }] })

// Giocatore di prova. rate: giri per battito, late: ritardo delle spinte, tap: ritardo della spallata.
function round({ rate = .7, late = 0, tap = 0, skip = [], wrongWay = false, hype = 20, extra = {} } = {}) {
  const show = gig(extra), [slot] = show.plan, log = []
  let p = { ...start(), hype }, angle = 0, tapped = tap === null, end
  for (let i = 0; i < (LAST + 2) / DT; i++) {
    const time = FROM + i * DT, n = time - FROM, part = phase(n)
    let x = 0, y = 0
    const near = shoveBeats(slot).findIndex((b, k) => !skip.includes(k) && n >= b + late && n < b + late + .3)
    if (near >= 0) [x, y] = arrows[slot.moves[near]]
    else if (part === 'run' || part === 'sprint') {
      angle += 2 * Math.PI * rate * DT * heading(slot, n) * (wrongWay ? -1 : 1)
      x = Math.cos(angle)
      y = Math.sin(angle)
    }
    const act = !tapped && n >= LAST + tap - 1e-6
    if (act) tapped = true
    p = play(p, { time, dt: DT, x, y, act, held: act }, show)
    if (p.move) log.push(p.move.name + (p.move.grade ?? ''))
    if (p.outcome) end ??= p
  }
  return { p, log, end }
}

test('Chi corre, regge le spinte e chiude a tempo vince senza cadute', () => {
  const { p, log, end } = round()
  assert.deepEqual(log, ['shove2', 'shove2', 'bump2'])
  assert.deepEqual([end.prize, end.mode, end.ring], [400, 'pit', undefined])
  assert.deepEqual([p.stats.won, p.stats.lost], [['circle'], []])
  assert.equal(p.stats.streak, 3)
})

test('Chi resta fermo cade, viene rialzato e perde l’evento', () => {
  const { p, log } = round({ rate: 0, skip: [0, 1], tap: null })
  assert.ok(log.filter(m => m === 'fall').length >= 3, log.join())
  assert.deepEqual(p.stats.lost, ['circle'])
  assert.equal(p.mode, 'pit')
})

test('Ruotare nel verso sbagliato non fa correre', () => {
  assert.deepEqual(round({ wrongWay: true }).p.stats.lost, ['circle'])
})

test('Una spinta mancata fa cadere, ma si può ancora vincere con un premio ridotto', () => {
  const { log, end } = round({ skip: [0] })
  assert.deepEqual(log, ['fall', 'shove2', 'bump2'])
  assert.ok(end.outcome.won)
  assert.equal(end.prize, 300)
})

test('Una spinta in ritardo vale Buono, troppo in ritardo fa cadere', () => {
  assert.equal(round({ late: .15 }).log[0], 'shove1')
  assert.equal(round({ late: -.25 }).log[0], 'shove1') // in anticipo ma tenuta fino al battito
  assert.equal(round({ late: .25 }).log[0], 'fall')
})

test('La spallata è facoltativa e ha un solo tentativo', () => {
  assert.ok(round({ tap: null }).end.outcome.won)
  assert.equal(round({ tap: -.3 }).log.at(-1), 'miss')
})

test('Nel secondo cerchio il gruppo inverte il verso e le spinte sono tre', () => {
  const extra = { twist: true, moves: [0, 2, 1] }
  assert.equal(round({ extra }).log.join(), 'shove2,shove2,shove2,bump2')
  const step = n => lap(extra, n + .1) - lap(extra, n)
  assert.ok(step(3) > 0 && step(12) < 0)
  // Nessuno scatto: la posizione è continua anche al cambio di verso.
  for (let n = 0; n < 18; n += .05) assert.ok(Math.abs(lap(extra, n + .05) - lap(extra, n)) < .08)
})

test('Nel cerchio non si poga e si resta sull’ovale', () => {
  const show = gig()
  let p = start()
  for (let i = 0; i < 180; i++) p = play(p, { time: FROM + i * DT, dt: DT, act: i === 90 }, show)
  assert.equal(p.mode, 'circle')
  assert.equal(action(p), '')
  assert.equal(p.stats.miss, 0)
  for (const a of [0, 1, 2, 3, 4, 5, 6]) assert.ok(spot(a).y > .2 && spot(a).y < .8)
})

test('Chi è sul palco entra nel cerchio appena torna nel pit', () => {
  const show = gig()
  let p = { ...start(), mode: 'stage', x: .5, y: 0, last: FROM, stageUntil: FROM + 3 }
  for (let i = 0; i < 300; i++) p = play(p, { time: FROM + i * DT, dt: DT }, show)
  assert.equal(p.mode, 'circle')
})
