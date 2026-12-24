import test from 'node:test'
import assert from 'node:assert/strict'
import { beatsOf, nextBeat, pulse, judge, gradeOf } from '../src/beat.js'
import { songs } from '../src/songs.js'

const steady = beatsOf({ tempo: [[.5, 60]], duration: 10 })

test('Un brano a velocità costante ha battiti equidistanti dal primo colpo alla fine', () => {
  assert.deepEqual(steady, [.5, 1.5, 2.5, 3.5, 4.5, 5.5, 6.5, 7.5, 8.5, 9.5])
})

test('I cambi di tempo non creano battiti doppi, buchi o ritardi', () => {
  for (const song of songs) {
    const beats = beatsOf(song)
    for (const [from] of song.tempo) assert.ok(beats.some(b => Math.abs(b - from) < 1e-9))
    const slow = 60 / Math.min(...song.tempo.map(t => t[1])), fast = 60 / Math.max(...song.tempo.map(t => t[1]))
    beats.slice(1).forEach((b, i) => {
      const gap = b - beats[i]
      assert.ok(gap > fast - .01 && gap < slow + .01, 'intervallo ' + gap + ' a ' + b)
    })
    assert.ok(beats.at(-1) >= song.end - slow)
  }
})

test('Il giudizio è simmetrico e sceglie il battito più vicino', () => {
  for (const [gap, grade] of [[0, 2], [.069, 2], [-.069, 2], [.072, 1], [-.129, 1], [.132, 0], [-.4, 0]]) {
    assert.equal(gradeOf(gap), grade)
    const result = judge(steady, 3.5 + gap)
    assert.equal(result.grade, grade)
    assert.equal(result.index, 3)
  }
  assert.equal(judge(steady, 0).index, 0)
  assert.equal(judge(steady, 40).index, 9)
})

test('La posizione nel battito è continua anche prima del primo e dopo l’ultimo', () => {
  assert.equal(pulse(steady, 3).at, 2.5)
  assert.equal(pulse(steady, .5).at, 0)
  assert.equal(pulse(steady, 0).at, -.5)
  assert.equal(pulse(steady, 11.5).at, 11)
  assert.equal(nextBeat(steady, 1.5), 1)
})
