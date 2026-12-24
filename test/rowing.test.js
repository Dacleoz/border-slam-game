import test from 'node:test'
import assert from 'node:assert/strict'
import { start, action } from '../src/pit.js'
import { play } from '../src/challenges.js'
import { strokes, strokeBeats, stage, seat } from '../src/rowing.js'
import { arrows, LAST } from '../src/gesture.js'

// Un battito al secondo. L'evento parte al battito 20.
const beats = Array.from({ length: 80 }, (_, i) => i)
const FROM = 20, DT = 1 / 60
const show = { beats, plan: [{ id: 'rowing', from: FROM, to: FROM + LAST + .9, moves: [3, 1] }] }

// rate: remate complete per battito nella parte veloce, late: ritardo dei colpi, skip: colpi saltati.
function round({ rate = 1, late = 0, tap = 0, skip = [], sideways = false } = {}) {
  const [slot] = show.plan, log = []
  let p = start(), tapped = tap === null, end
  for (let i = 0; i < (LAST + 2) / DT; i++) {
    const time = FROM + i * DT, n = time - FROM
    let x = 0, y = 0
    const near = strokeBeats.findIndex((b, k) => !skip.includes(k) && n >= b + late && n < b + late + .3)
    if (near >= 0) [x, y] = arrows[strokes(slot)[near]]
    else if (stage(n) === 'sprint') {
      y = Math.sin(2 * Math.PI * rate * n)
      if (sideways) [x, y] = [y, 0]
    }
    const act = !tapped && n >= LAST + tap - 1e-6
    if (act) tapped = true
    p = play(p, { time, dt: DT, x, y, act, held: act }, show)
    if (p.move) log.push(p.move.name + (p.move.grade ?? ''))
    if (p.outcome) end ??= p
  }
  return { p, log, end }
}

test('Chi rema a tempo, regge le onde e salta alla fine vince', () => {
  const { p, log, end } = round()
  assert.equal(log.join(), 'shove2,shove2,shove2,shove2,shove2,shove2,bump2')
  assert.deepEqual([end.prize, end.mode, end.ring, end.leap], [400, 'pit', undefined, FROM + LAST])
  assert.deepEqual([p.stats.won, p.stats.streak], [['rowing'], 7])
  assert.deepEqual([end.x, end.y], [seat.x, seat.y])
})

test('Chi resta fermo finisce in mare, viene ripescato e perde l’evento', () => {
  const { p, log } = round({ rate: 0, skip: [0, 1, 2, 3, 4, 5], tap: null })
  assert.deepEqual(log.slice(0, 3), ['clash', 'clash', 'fall'])
  assert.deepEqual([p.stats.lost, p.mode], [['rowing'], 'pit'])
})

test('Un colpo mancato non fa cadere, tre di fila sì e il premio cala', () => {
  assert.equal(round({ skip: [1] }).log.join(), 'shove2,clash,shove2,shove2,shove2,shove2,bump2')
  const { log, end } = round({ skip: [0, 1, 2] })
  assert.equal(log.filter(m => m === 'fall').length, 1)
  assert.deepEqual([end.outcome.won, end.prize], [true, 300])
})

test('I colpi in ritardo valgono Buono', () => {
  assert.equal(round({ late: .15 }).log[0], 'shove1')
  assert.equal(round({ late: .25 }).log[0], 'clash')
})

test('Nella parte veloce conta solo il movimento su e giù', () => {
  assert.ok(round({ tap: null }).end.outcome.won)
  const flat = round({ sideways: true, tap: null })
  assert.ok(flat.log.includes('fall'))
  assert.ok(!flat.end.outcome.won)
})

test('Durante la Remata il pulsante compare solo per il salto', () => {
  let p = start()
  for (let i = 0; i < 180; i++) p = play(p, { time: FROM + i * DT, dt: DT, act: i === 60 }, show)
  assert.deepEqual([p.mode, action(p), p.stats.miss], ['rowing', '', 0])
  assert.equal(action({ ...p, ring: { ...p.ring, phase: 'bump' } }), 'Salta')
})
