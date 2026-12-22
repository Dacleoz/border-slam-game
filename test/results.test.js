import test from 'node:test'
import assert from 'node:assert/strict'
import { rank, record } from '../src/results.js'

test('Il grado dipende solo dai punti, compresa la soglia per Leggenda del pit', () => {
  for (const [points, name, missing] of [
    [0, 'Nuova leva', 2500], [2499, 'Nuova leva', 1], [2500, 'Mosher', 3000],
    [5499, 'Mosher', 1], [5500, 'Veterano del pit', 3500], [8999, 'Veterano del pit', 1],
    [9000, 'Leggenda del pit', 0], [13500, 'Leggenda del pit', 0]
  ]) assert.deepEqual(rank(points), { name, missing })
})

test('Il record sopravvive a pareggi e risultati peggiori e riconosce i miglioramenti', () => {
  const data = new Map()
  const storage = { getItem: key => data.get(key), setItem: (key, value) => data.set(key, String(value)) }
  assert.deepEqual(record(100, storage), { best: 100, improved: true })
  assert.deepEqual(record(100, storage), { best: 100, improved: false })
  assert.deepEqual(record(50, storage), { best: 100, improved: false })
  assert.deepEqual(record(120, storage), { best: 120, improved: true })
  assert.deepEqual(record(0, storage), { best: 120, improved: false })
  assert.deepEqual(record(50, { getItem: () => '50' }), { best: 50, improved: false })
  assert.deepEqual(record(50, { getItem: () => '60' }), { best: 60, improved: false })
})

test('Un record corrotto o la memoria bloccata non interrompono il finale', () => {
  const broken = { getItem: () => 'oops', setItem() {} }
  assert.deepEqual(record(10, broken), { best: 10, improved: true })
  assert.equal(record(5, null), null)
  assert.equal(record(50, { getItem: () => '20', setItem() { throw Error() } }), null)
  assert.deepEqual(record(0, { getItem: () => '-10' }), { best: 0, improved: false })
  assert.deepEqual(record(10, { ...broken, getItem: () => '45.5' }), { best: 10, improved: true })
})

test('Il record del brano si rilegge dal browser e non tocca altri brani', t => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  const data = new Map([['border-slam:atlas-forgotten:best','130'], ['altro','300']])
  const value = { getItem: key => data.get(key), setItem: (key, v) => data.set(key, v) }
  Object.defineProperty(globalThis, 'localStorage', { value, configurable: true })
  t.after(() => {
    if (old) Object.defineProperty(globalThis, 'localStorage', old)
    else delete globalThis.localStorage
  })
  assert.deepEqual(record(100), { best: 130, improved: false })
  assert.deepEqual(record(190), { best: 190, improved: true })
  assert.equal(data.get('altro'), '300')
})
