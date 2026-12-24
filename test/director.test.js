import test from 'node:test'
import assert from 'node:assert/strict'
import { gig, kinds, INTRO, FIRST, READY } from '../src/director.js'
import { songs } from '../src/songs.js'

const brani = [songs[0], { id: 'corto', duration: 90, end: 90, tempo: [[.2, 110]] }, { id: 'lungo', duration: 320, end: 316, tempo: [[1, 70]] }]
const seeds = Array.from({ length: 40 }, (_, i) => i * 7919)

test('Lo stesso seme ripete la scaletta, semi diversi la cambiano', () => {
  assert.deepEqual(gig(songs[0], 5).plan, gig(songs[0], 5).plan)
  const orders = new Set(seeds.map(s => gig(songs[0], s).plan.map(e => e.id).join()))
  assert.ok(orders.size > 20)
})

test('Ogni scaletta è giocabile con brani di durata e velocità diverse', () => {
  for (const song of brani) for (const seed of seeds) {
    const { plan, beats } = gig(song, seed)
    assert.ok(plan[0].from >= INTRO)
    assert.ok(plan.some(e => e.id === 'wall'), song.id + ' senza Wall of death')
    assert.equal(plan.at(-1).id, 'finale')
    assert.ok(plan.at(-1).to <= song.end)
    plan.forEach((e, i) => {
      assert.ok(beats.includes(e.from), 'inizio fuori dal battito')
      if (e.id === 'wall') assert.ok(beats.includes(e.go) && e.go - e.from >= READY && e.go - e.from < READY + 1 && e.go < e.to)
      if (!i) return
      assert.ok(e.from - plan[i - 1].to >= 2, 'pausa troppo breve')
      assert.notEqual(e.id, plan[i - 1].id)
    })
  }
})

test('Un solo imprevisto alla volta, quelli da aiutare solo nelle pause', () => {
  for (const song of brani) for (const seed of seeds) {
    const { plan, surprises, end } = gig(song, seed)
    surprises.forEach((s, i) => {
      assert.ok(s.from >= INTRO && s.from < end)
      if (i) assert.ok(s.from - surprises[i - 1].from >= 4, song.id + ' imprevisti troppo vicini')
      const event = plan.find(e => s.from >= e.from && s.from < e.to)
      if (['beer', 'mosher'].includes(s.kind)) assert.ok(!event || !kinds[event.id].calm)
      else assert.ok(!event && s.from > plan[0].to, s.kind + ' a ' + s.from)
    })
  }
})

test('Nel brano vero ogni partita ha due surfer, due fan a terra, birra e mosher', () => {
  for (const seed of seeds) {
    const { surprises } = gig(songs[0], seed), count = kind => surprises.filter(s => s.kind === kind).length
    assert.deepEqual([count('surfer'), count('fallen')], [2, 2])
    assert.ok(count('beer') > 2 && count('mosher') > 2, count('beer') + ' ' + count('mosher'))
  }
})

const count = (plan, id) => plan.filter(e => e.id === id).length
test('Nel brano vero ci sono sempre due Circle pit, Remata e Wall of death, gli altri ruotano', () => {
  const seen = new Set()
  for (const seed of seeds) {
    const { plan, end } = gig(songs[0], seed), rounds = plan.filter(e => e.id === 'circle')
    assert.deepEqual([plan.length, rounds.length, count(plan, 'rowing'), count(plan, 'wall')], [8, 2, 1, 1])
    assert.deepEqual(rounds.map(e => [!!e.twist, e.moves.length]), [[false, 2], [true, 3]])
    assert.ok(rounds[1].from > end / 2)
    for (const { moves } of rounds) moves.forEach((m, i) => assert.notEqual(m, moves[i - 1]))
    assert.deepEqual([...plan.find(e => e.id === 'rowing').moves].sort(), [1, 3])
    assert.equal(count(plan, 'lighters') + count(plan, 'chorus'), 1)
    plan.forEach(e => seen.add(e.id))
  }
  assert.equal(seen.size, Object.keys(kinds).length)
})

test('Prima degli eventi con un gesto nuovo c’è il tempo del giro completo', () => {
  for (const song of brani) for (const seed of seeds) {
    const { plan } = gig(song, seed)
    assert.ok(plan[0].from >= FIRST && kinds[plan[0].id].easy)
    plan.slice(1).forEach((e, i) => {
      if (!['pogo', 'dive', 'surf', 'finale'].includes(e.id)) assert.ok(e.from - plan[i].to >= 12, song.id + ' ' + e.id)
    })
  }
})
