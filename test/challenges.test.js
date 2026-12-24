import test from 'node:test'
import assert from 'node:assert/strict'
import { action, start, hands } from '../src/pit.js'
import { play } from '../src/challenges.js'
import { kinds } from '../src/director.js'

// Un battito al secondo, così i tempi si leggono a colpo d'occhio.
const beats = Array.from({ length: 200 }, (_, i) => i)
const show = (...plan) => ({ beats, plan })
const empty = show()
const slot = (id, from, extra) => ({ id, from, to: from + 12, ...extra })
const tick = (p, time, input, s = empty) => play(p, { time, ...input }, s)
const press = (p, time, s) => tick(p, time, { act: true, held: true }, s)
const climb = (p, time, s) => tick({ ...p, y: 0, gate: true }, time, { act: true }, s)
const frames = (p, from, to, s, input = {}, place = q => q) => {
  for (let t = from; t <= to; t += .5) p = tick(place(p, t), t, { dt: .5, ...input }, s)
  return p
}
const surfing = p => ({ ...p, x: hands(p.y) })
const rich = { ...start(), score: 100, hype: 50 }

test('I punti seguono precisione e livello della Carica', () => {
  assert.equal(press(start(), 1).score, 16)
  assert.equal(press(start(), 1.1).score, 8)
  assert.equal(press(start(), 1.4).score, 0)
  assert.equal(press({ ...start(), hype: 35 }, 1).score, 32)
  assert.equal(press({ ...start(), hype: 70 }, 1).score, 48)
})

test('La serie cresce a tempo e un errore la azzera', () => {
  const three = [1, 2, 3].reduce((p, t) => press(p, t), start())
  assert.equal(three.stats.streak, 3)
  const miss = press(three, 3.5)
  assert.deepEqual([miss.stats.streak, miss.stats.best, miss.stats.miss, miss.stats.perfect], [0, 3, 1, 3])
})

test('Il tutorial non toglie Carica, dopo gli errori pesano', () => {
  assert.equal(press(start(), 5.5).hype, 20)
  assert.equal(press(start(), 13.5).hype, 17)
})

test('Un evento parte e finisce secondo la scaletta, non secondo il brano', () => {
  for (const from of [20, 77]) {
    const s = show(slot('dive', from))
    assert.equal(tick(start(), from - .01, {}, s).event, undefined)
    const p = tick(start(), from, {}, s)
    assert.equal(p.event.title, kinds.dive.title)
    const end = tick(p, from + 12, {}, s)
    assert.equal(end.event, undefined)
    assert.deepEqual(end.outcome, { id: 'dive', won: false, time: from + 12 })
    assert.deepEqual(end.stats.lost, ['dive'])
    assert.ok(end.hype < p.hype)
  }
})

test('Un evento riuscito paga una sola volta e non risulta poi fallito', () => {
  const s = show(slot('dive', 20))
  const won = press(climb(tick(start(), 20, {}, s), 21, s), 22, s)
  assert.equal(won.score, 30 + 60 + 400)
  assert.ok(won.hype > 38)
  const after = tick(tick(won, 23, {}, s), 32, {}, s)
  assert.deepEqual([after.stats.won, after.stats.lost], [['dive'], []])
  assert.equal(after.prize, 0)
})

test('Tutti nel pit conta solo i pogo a tempo', () => {
  const s = show(slot('pogo', 20))
  let p = tick(start(), 20, {}, s)
  for (const t of [21, 22, 23, 24, 25]) p = press(press(p, t, s), t + .5, s)
  assert.equal(p.event.value, 5)
  assert.ok(press(p, 26, s).event.done)
})

test('Circle pit ferma i pericoli e lascia accesi i settori', () => {
  const s = show(slot('circle', 21, { to: 37.9, moves: [1, 3] }))
  const p = frames({ ...start(), zones: Array(6).fill(.4) }, 21, 30, s)
  assert.equal(p.mode, 'circle')
  assert.equal(p.risk, undefined)
  assert.deepEqual(p.zones, Array(6).fill(.4))
})

test('Il solo pogo non apre il ×3, un evento riuscito sì', () => {
  const hot = { ...start(), hype: 69.5 }
  assert.ok(press(hot, 20).hype < 70)
  const s = show(slot('dive', 20))
  assert.ok(press(climb(hot, 21, s), 22, s).hype > 70)
})

test('Accendini non riesce più senza toccare nulla', () => {
  const s = show(slot('lighters', 20))
  assert.equal(frames(start(), 20, 31, s).event.value, 0)
  const lit = press(tick(start(), 20, {}, s), 20.5, s)
  assert.ok(frames(lit, 21, 26, s).event.done)
  assert.equal(frames(lit, 21, 31, s, { x: 1 }).event.value, 0)
})

test('Coro: il microfono vale l’evento, poi si può solo tuffarsi', () => {
  const s = show(slot('chorus', 20))
  const p = climb({ ...tick(start(), 20, {}, s), x: .7 }, 21, s)
  assert.equal(action(p), 'Mic Grab')
  const mic = press(p, 21.5, s)
  assert.ok(mic.event.done)
  assert.equal(mic.mode, 'stage')
  assert.equal(action(mic), 'Tuffati')
})

test('Mani in alto conta solo il surf continuo dentro l’evento', () => {
  const s = show(slot('surf', 20))
  let p = tick(start(), 20, {}, s)
  p = tick(press(climb(p, 20.4, s), 20.8, s), 21.4, {}, s) // sulle mani da 21,4
  p = tick(surfing(p), 23.3, {}, s)
  assert.ok(!p.event.done)
  assert.ok(tick(surfing(p), 23.5, {}, s).event.done)
})

const wall = show(slot('wall', 20, { go: 30, to: 31.6 }))
const ready = () => ({ ...tick(start(), 20, {}, wall), x: .1 })

test('Wall of death riuscito: rilascio sul via, impatto e premio', () => {
  const run = tick(press(ready(), 28, wall), 30, { held: false }, wall)
  assert.equal(run.mode, 'charge')
  const slam = tick(run, 30.4, {}, wall)
  assert.ok(slam.event.done)
  assert.equal(slam.slam, 30.4)
  assert.equal(slam.score, 300 + 400)
  assert.deepEqual(slam.stats.won, ['wall'])
})

test('Wall of death mancato: si viene travolti una sola volta', () => {
  const p = { ...ready(), score: 80, hype: 50 }
  assert.equal(tick(p, 30.13, {}, wall).mode, 'pit')
  const hit = tick(p, 30.2, {}, wall)
  assert.equal(hit.mode, 'recover')
  assert.equal(hit.reaction.kind, 'wall')
  assert.equal(hit.score, 30)
  assert.equal(Math.round(hit.hype), 36)
  const later = tick(tick(hit, 31.3, {}, wall), 31.7, {}, wall)
  assert.equal(later.mode, 'pit')
  assert.deepEqual(later.stats.lost, ['wall'])
})

test('La security precede il tuffo allo scadere dei tre secondi', () => {
  const p = climb(rich, 1)
  assert.equal(p.risk.kind, 'security')
  assert.equal(press(p, 3.99).mode, 'dive')
  const caught = press(p, 4)
  assert.equal(caught.mode, 'recover')
  assert.equal(caught.loss, 50)
  assert.equal(tick(caught, 4.9).y, .3)
})

test('I punti non scendono mai sotto zero', () => {
  assert.equal(tick(climb(start(), 1), 4).score, 0)
})

const lit = p => p.zones.filter(z => z === 1).length
test('Sei Perfetti aprono il palco, un errore spegne un settore', () => {
  let p = start()
  for (const t of [13, 14, 15, 16, 17]) p = press(p, t)
  assert.deepEqual([lit(p), p.gate], [5, false])
  assert.equal(lit(press(p, 17.5)), 4)
  p = press(p, 18)
  assert.deepEqual([p.gate, p.deeds[0].name, action(p)], [true, 'gate', ''])
  const good = [13, 14, 15, 16, 17, 18].reduce((q, t) => press(q, t + .1), start())
  assert.deepEqual([lit(good), good.gate], [3, false])
})

test('Nel tutorial un errore non spegne settori', () => {
  assert.equal(lit(press(press(start(), 5), 5.5)), 1)
})

// Dal palco aperto fino in fondo alla sala, seguendo le mani.
function ride(p, from, s, until = 9) {
  p = press(climb(p, from, s), from + .4, s)
  for (let t = from + .5; t < from + until && p.mode !== 'pit'; t += .02) p = tick(surfing(p), t, { dt: .02 }, s)
  return p
}
const full = () => ({ ...start(), zones: Array(6).fill(1), gate: true })

test('Il giro completo premia e la sala va riaccesa', () => {
  const p = ride(full(), 13)
  assert.deepEqual([p.mode, p.deeds.map(d => d.name), p.gate, lit(p)], ['pit', ['ride'], false, 0])
  assert.equal(action(p), 'Poga')
})

test('Chi perde le mani non ha il premio e deve riaccendere la sala', () => {
  let p = tick(press(climb(full(), 13), 13.4), 14)
  for (let t = 14.02; p.mode === 'surf'; t += .02) p = tick(p, t, { dt: .02, x: -1 })
  assert.deepEqual([p.deeds, p.gate], [[], false])
})

// Un frame alla volta: sale a from, si tuffa e arriva in fondo dopo circa 5,6 secondi.
const during = (from, s) => ride(full(), from, s)
test('Un evento aspetta che il giro sulle mani sia finito, poi dura quanto previsto', () => {
  const s = show(slot('circle', 20, { to: 36.9, moves: [1, 3] }))
  const stage = tick(climb(full(), 19, s), 20.2, {}, s)
  assert.deepEqual([stage.mode, stage.event], ['stage', undefined])
  const p = during(18.5, s)
  assert.deepEqual([p.deeds.map(d => d.name), p.event.id, p.event.from, p.stats.lost], [['ride'], 'circle', 24, []])
  assert.ok(Math.abs(p.event.to - 40.9) < 1e-9)
  assert.equal(tick(p, 25, {}, s).mode, 'circle')
})

test('Anche Stage dive e Wall of death aspettano, con il via sul battito', () => {
  const dive = during(18.5, show(slot('dive', 20)))
  assert.deepEqual([dive.event.id, dive.event.done], ['dive', false])
  const wall = during(18.5, show(slot('wall', 20, { go: 30, to: 31.6 })))
  assert.deepEqual([wall.event.from, wall.event.go], [24, 34])
})

test('Un evento rimandato non si sovrappone al successivo e l’Ultimo giro finisce col brano', () => {
  const s = show(slot('dive', 20), slot('finale', 33, { to: 57 }))
  let p = during(18.5, s)
  assert.equal(p.event.to, 36)
  p = tick(p, 35, {}, s)
  assert.equal(p.event.id, 'dive')
  p = tick(p, 36, {}, s)
  assert.deepEqual([p.event.id, p.event.from, p.event.to, p.stats.lost], ['finale', 36, 57, ['dive']])
  // Finito il suo turno, un evento non riparte.
  assert.equal(tick(p, 57, {}, s).event, undefined)
})

test('Tutti nel pit riuscito lascia il palco aperto', () => {
  const s = show(slot('pogo', 20))
  let p = tick(start(), 20, {}, s)
  for (const t of [21, 22, 23, 24, 25, 26]) p = press(p, t + .1, s)
  assert.ok(p.event.done && p.gate)
})
