import test from 'node:test'
import assert from 'node:assert/strict'
import { start } from '../src/pit.js'
import { level, worth, fuelFor, hypeAfter } from '../src/hype.js'

const quiet = { up: 0, down: 0, dt: 1 }

test('Le soglie 35 e 70 cambiano livello', () => {
  assert.deepEqual([0, 34.9, 35, 69.9, 70, 100].map(level), [0, 0, 1, 1, 2, 2])
})

test('Il Perfetto vale più del Buono, l’errore non dà punti e toglie Carica', () => {
  assert.equal(worth({ name: 'pogo', grade: 2 }), 16)
  assert.equal(worth({ name: 'pogo', grade: 1 }), 8)
  assert.equal(worth({ name: 'miss' }), 0)
  assert.deepEqual(fuelFor(start(), { move: { name: 'miss' } }), { up: 0, down: -3 })
})

test('Nell’Ultimo giro la Carica cresce il doppio', () => {
  const change = { move: { name: 'pogo', grade: 2 } }
  assert.equal(fuelFor({ event: { id: 'finale' } }, change).up, 2 * fuelFor({}, change).up)
})

test('La Carica resta fra 0 e 100, si sale più piano in alto e il tutorial non punisce', () => {
  assert.equal(hypeAfter(2, { ...quiet, down: -10 }), 0)
  assert.equal(hypeAfter(99, { ...quiet, up: 90 }), 100)
  const gain = h => hypeAfter(h, { ...quiet, up: 10, calm: true }) - h
  assert.ok(gain(10) > gain(40) && gain(40) > gain(75))
  assert.equal(hypeAfter(30, { ...quiet, down: -10, intro: true }), 30)
  assert.equal(hypeAfter(30, { ...quiet, up: 50, intro: true }), 35)
  assert.ok(hypeAfter(80, quiet) < 80)
  assert.equal(hypeAfter(80, { ...quiet, calm: true, idle: true }), 80)
  assert.equal(hypeAfter(20, quiet), 20)
  assert.equal(hypeAfter(20, { ...quiet, idle: true }), 19)
})

test('Il pogo da solo si ferma sotto la soglia del ×3, ma tiene acceso un locale già in fiamme', () => {
  const pogo = { ...quiet, up: 10, calm: true, tame: true }
  assert.equal(level(hypeAfter(69, pogo)), 1)
  assert.equal(level(hypeAfter(69, { ...pogo, tame: false })), 2)
  assert.ok(hypeAfter(75, pogo) > 75)
})
