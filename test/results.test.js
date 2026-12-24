import test from 'node:test'
import assert from 'node:assert/strict'
import { rank, record, advice, precision } from '../src/results.js'

test('Le soglie dei gradi seguono la durata del brano', () => {
  for (const [points, seconds, name, missing] of [
    [0, 200, 'Nuova leva', 7000], [6999, 200, 'Nuova leva', 1], [7000, 200, 'Mosher', 12200],
    [19200, 200, 'Veterano del pit', 4400], [23600, 200, 'Leggenda del pit', 0],
    [3500, 100, 'Mosher', 6100], [11800, 100, 'Leggenda del pit', 0]
  ]) assert.deepEqual(rank(points, seconds), { name, missing })
})

test('La precisione conta gli errori e non divide per zero', () => {
  assert.equal(precision({ perfect: 0, good: 0, miss: 0 }), 0)
  assert.equal(precision({ perfect: 2, good: 1, miss: 1 }), 75)
})

test('Il consiglio parte dal problema più grave', () => {
  const stats = { perfect: 9, good: 0, miss: 0, lost: [], ignored: 0 }
  assert.match(advice({ ...stats, miss: 20, lost: ['wall'] }, 0), /anello/)
  assert.match(advice({ ...stats, lost: ['circle', 'wall'] }, 90), /VIA/)
  assert.match(advice({ ...stats, ignored: 2 }, 90), /a terra/)
  assert.match(advice(stats, 40), /settori/)
  assert.match(advice(stats, 90), /Perfetto/)
})

const memory = entries => {
  const data = new Map(entries)
  return { data, getItem: key => data.get(key), setItem: (key, value) => data.set(key, String(value)) }
}

test('Il record sopravvive a pareggi e risultati peggiori', () => {
  const storage = memory()
  assert.deepEqual(record(100, 'a', storage), { best: 100, improved: true })
  assert.deepEqual(record(100, 'a', storage), { best: 100, improved: false })
  assert.deepEqual(record(50, 'a', storage), { best: 100, improved: false })
  assert.deepEqual(record(120, 'a', storage), { best: 120, improved: true })
})

test('Ogni brano ha il suo record e quello del vecchio regolamento resta intatto', () => {
  const storage = memory([['border-slam:a:best', '9999']])
  assert.deepEqual(record(100, 'a', storage), { best: 100, improved: true })
  assert.deepEqual(record(10, 'b', storage), { best: 10, improved: true })
  assert.equal(storage.data.get('border-slam:a:best'), '9999')
})

test('Un record corrotto o la memoria bloccata non interrompono il finale', () => {
  assert.deepEqual(record(10, 'a', { getItem: () => 'oops', setItem() {} }), { best: 10, improved: true })
  assert.deepEqual(record(0, 'a', { getItem: () => '-10' }), { best: 0, improved: false })
  assert.equal(record(50, 'a', { getItem: () => '20', setItem() { throw Error() } }), null)
  assert.equal(record(5, 'a', null), null)
})
