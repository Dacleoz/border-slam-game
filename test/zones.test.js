import test from 'node:test'
import assert from 'node:assert/strict'
import { zoneOf, centre, cold, light, allLit, litCount } from '../src/zones.js'

test('I sei settori coprono tutta la sala, bordi compresi', () => {
  assert.deepEqual([[0, 0], [1, 0], [.49, .5], [.5, .5], [0, 1], [1, 1]].map(([x, y]) => zoneOf(x, y)), [0, 1, 2, 3, 4, 5])
  cold().forEach((_, i) => assert.equal(zoneOf(centre(i).x, centre(i).y), i))
})

const corner = { x: .9, y: .9 }
test('La sala si accende dal settore più vicino e si spegne dal più lontano', () => {
  const one = light(cold(), corner, 1)
  assert.deepEqual(one, [0, 0, 0, 0, 0, 1])
  const three = light(light(one, corner, 1), corner, 1)
  assert.equal(three[5] + three[4] + three[3], 3)
  assert.equal(light(three, corner, -1)[5], 1)
  assert.equal(litCount(light(three, corner, -1)), 2)
})

test('Mezzi settori si sommano e il resto passa al settore dopo', () => {
  const half = light(cold(), corner, .5)
  assert.deepEqual([half[5], litCount(half)], [.5, 0])
  const more = light(half, corner, 1)
  assert.deepEqual([more[5], more.reduce((a, b) => a + b)], [1, 1.5])
})

test('Non si scende sotto zero né si supera la sala piena', () => {
  assert.deepEqual(light(cold(), corner, -1), cold())
  assert.ok(allLit(light(cold(), corner, 9)))
  assert.ok(!allLit(light(cold(), corner, 5.5)))
})
