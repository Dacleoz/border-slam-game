import test from 'node:test'
import assert from 'node:assert/strict'
import { action, start } from '../src/pit.js'
import { play, orbit } from '../src/challenges.js'

const tick = (p, time, input) => play(p, { time, ...input })
const press = (p, time) => tick(p, time, { act: true })
const climb = (p, time) => tick(p, time, { y: -1, dt: 1, act: true })
const ride = (p, t) => tick(press(p, t), t + .6)

function sequence(t, delay = 1) {
  const stage = climb(press(start(), t), t + delay)
  const surf = ride(stage, t + delay + .5)
  const one = tick(surf, t + delay + 1.6)
  const two = tick(one, t + delay + 2.1)
  return tick(two, t + delay + 2.6)
}

test('La combo paga al terzo premio, una sola volta, entro 6 secondi', () => {
  const p = sequence(0)
  assert.equal(p.score, 320)
  assert.equal(p.gain, 20) // Le etichette della mossa e della combo sono distinte.
  assert.ok(!p.combo)
  assert.equal(tick(p, 4.11).score, 340)
  assert.equal(sequence(0, 3.4).score, 320)
  assert.equal(sequence(0, 3.41).score, 220)
  assert.equal(sequence(117).score, 640)
  assert.equal(sequence(124).score, 480) // Solo pogo, salita e tuffo sono doppi.
})

test('La caduta cancella la combo e un nuovo pogo fa ripartire i 6 secondi', () => {
  const walking = tick(press(start(), 0), .3, { y: -1, dt: .3 })
  assert.equal(walking.combo.until, 6)
  const p = ride(climb(press(start(), 0), 1), 1.5)
  const fall = tick(p, 2.6, { x: -1, dt: .5 })
  assert.equal(fall.mode, 'pit')
  assert.ok(!fall.combo)
  assert.equal(fall.score, 160)
  assert.equal(press(press(start(), 0), 1).combo.until, 7)
})

test('I quattro richiami durano 12 secondi e il tempo di pausa non li consuma', () => {
  for (const [at, title] of [[42,'Tutti nel pit!'],[104,'Stage dive!'],[147,'Mani in alto!'],[190,'Ultimo giro!']]) {
    const waiting = tick(start(), at - .01)
    assert.ok(!waiting.event)
    const p = tick(waiting, at)
    assert.equal(p.event.title, title)
    assert.deepEqual(tick(p, at).event, p.event)
    assert.equal(tick(p, at + 11.99).event.title, title)
    assert.ok(!tick(p, at + 12).event)
  }
})

test('Tutti nel pit conta solo cinque salti validi tra 0:42 e 0:54', () => {
  const before = press(start(), 41.5)
  const dodge = tick(before, 42, { x: 1, dt: .5, act: true })
  const p = [42.1, 42.5, 43, 43.5].reduce(press, dodge)
  assert.equal(p.score, 50)
  assert.equal(press(p, 54).score, 60)
  const win = press(p, 53.99)
  assert.equal(win.score, 160)
  assert.equal([44, 45, 46, 47, 48].reduce(press, p).score, 200)
})

test('Stage dive vale 200 punti oltre ai 200 del tuffo, una sola volta', () => {
  const p = climb(start(), 103)
  assert.equal(press(p, 103.99).score, 150)
  const won = press(p, 104)
  assert.equal(won.score, 450)
  const fall = tick(tick(won, 105), 106, { x: -1, dt: .5 })
  assert.equal(press(climb(fall, 107), 108).score, 750)
  assert.equal(press(climb(start(), 115), 116).score, 300)
})

test('Mani in alto richiede due secondi di surf continuo dentro la finestra', () => {
  const p = ride(climb(start(), 145), 145.5)
  const early = tick(p, 148.99)
  assert.equal(early.score, 170)
  const win = tick(early, 149)
  assert.equal(win.score, 270)
  assert.equal(tick(win, 150).score, 290)
  const fall = tick(early, 149, { x: -1, dt: .5 })
  const again = ride(climb(fall, 150), 151)
  assert.equal(tick(again, 153.5).score, 340)
  assert.equal(tick(again, 153.6).score, 440)
})

test('Ultimo giro premia la prima combo completata nella finestra', () => {
  assert.equal(sequence(186).score, 320)
  assert.equal(sequence(187).score, 420)
  assert.equal(sequence(190).score, 420)
  assert.equal(sequence(199).score, 320)
})

test('Birra visibile prima della caduta, una sola perdita senza andare sotto zero', () => {
  assert.ok(!tick(start(), 0).risk)
  const p = press(tick(start(), 5), 6.49)
  assert.equal(p.score, 10)
  assert.ok(p.combo)
  const hit = tick(p, 6.5)
  assert.equal(hit.score, 0)
  assert.ok(!hit.combo)
  assert.equal(press(hit, 7).score, 0)
  assert.equal(press(hit, 7.2).score, 10)
  const rich = tick({ ...start(), score: 100 }, 5)
  assert.equal(tick(rich, 7).score, 80)
  const safe = tick(rich, 6.5, { x: -1, dt: .4 })
  assert.equal(safe.score, 100)
  assert.equal(tick(rich, 6.5, { y: 1, dt: .4 }).score, 100)
  assert.equal(tick(safe, 10.5, { x: 1, dt: .4 }).score, 100)
  assert.equal(tick(safe, 10.49, { x: 1, dt: .4 }).score, 80)
  const edge = tick({ ...start(), x: 0, score: 100 }, 5)
  assert.equal(tick({ ...edge, x: .14 }, 7).score, 80)
})

test('Le cariche arrivano da entrambi i lati e colpiscono solo al passaggio', () => {
  for (const [t, dir] of [[14,1], [32,-1]]) {
    const p = tick({ ...start(), score: 30, x: .5 - dir * .29 }, t + .5)
    assert.equal(p.risk.dir, dir)
    assert.equal(tick(p, t + 1.5).score, 30)
    assert.equal(tick(p, t + 2).score, 0)
    assert.equal(tick(p, t + 2.5).score, 30)
  }
})

test('Sfiorare il bordo della carica salva il giocatore', () => {
  const p = tick({ ...start(), score: 50, y: 0 }, 14)
  const t = 15.75
  const x = tick(p, t).risk.x
  assert.equal(tick({ ...p, x: x + .09 }, t).score, 50)
  assert.equal(tick({ ...p, x, y: .095 }, t).score, 50)
  assert.equal(tick({ ...p, x: x + .089, y: .094 }, t).score, 20)
})

test('Il mosher mantiene la traiettoria indicata, anche il ×2 costa solo 30 punti', () => {
  for (const t of [14, 104]) {
    const p = tick({ ...start(), score: 80 }, t)
    assert.equal(p.risk.kind, 'mosher')
    assert.equal(tick(p, t + 1.49).score, 80)
    const hit = tick(p, t + 2.5)
    assert.equal(hit.score, 50)
    assert.equal(tick(hit, t + 2.51).score, 50)
    assert.ok(!tick(hit, t + 3.5).risk)
    assert.equal(tick(p, t + 2.5, { y: -1, dt: .5 }).score, 80)
    const dodge = tick(p, t + 2, { y: 1, dt: .5 })
    assert.ok(tick(dodge, t + 3.49).risk)
    assert.ok(!tick(dodge, t + 3.5).risk)
  }
})

test('Il giocatore non viene colpito senza preavviso o durante un tuffo', () => {
  const p = { ...start(), score: 80 }
  assert.ok(!tick(p, 6.5).risk)
  const stage = climb(tick(p, 5), 6)
  const dive = press(stage, 6.5)
  assert.equal(dive.score, 230)
  assert.ok(!dive.risk)
  const surfing = tick(dive, 7.5)
  assert.equal(surfing.mode, 'surf')
  assert.ok(!surfing.risk)
})

test('Alla scadenza la security precede il tuffo e riporta il giocatore nel pit', () => {
  const p = climb(press(start(), 0), 1)
  assert.equal(p.risk.kind, 'security')
  assert.equal(tick(p, 3.99).score, 60)
  assert.equal(press(p, 3.99).score, 160)
  assert.equal(press(p, 4.01).score, 10)
  const hit = press(p, 4)
  assert.equal(hit.score, 10)
  assert.ok(!hit.combo)
  assert.equal(action(press(hit, 4.89)), '')
  const landed = tick(hit, 4.9)
  assert.equal(action(landed), 'Poga')
  assert.equal(landed.y, .3)
  assert.equal(landed.score, 10)
  assert.equal(press(hit, 4.9).score, 20)
})

const bySinger = time => climb({ ...start(), x: .71 }, time)

test('Mic Grab vicino al cantante solo nel breakdown, poi serve un secondo tocco', () => {
  const p = bySinger(103)
  assert.equal(action(p, 103.99), 'Tuffati')
  assert.equal(action(p, 104), 'Mic Grab')
  assert.equal(action(climb(start(), 104), 105), 'Tuffati')
  assert.equal(action({ ...p, x: .599 }, 104), 'Tuffati')
  assert.equal(action({ ...p, x: .6 }, 104), 'Mic Grab')
  assert.equal(action(bySinger(125), 125.99), 'Mic Grab')
  assert.equal(action(bySinger(125), 126), 'Tuffati')
  const mic = press(p, 104)
  assert.equal(mic.score, 250)
  assert.equal(mic.mode, 'stage')
  assert.equal(mic.event.done, false)
  assert.equal(action(mic, 104), 'Tuffati')
  assert.equal(press(mic, 104.379).score, 250)
  const dive = press(mic, 104.38)
  assert.equal(dive.mode, 'dive')
  assert.equal(dive.score, 650)
  assert.ok(dive.event.done)
  assert.equal(tick(dive, 105).mode, 'surf')
})

test('L’urlo non prolunga il tempo sul palco e non si può ripetere risalendo', () => {
  const stage = bySinger(105)
  assert.equal(press(stage, 105.37).score, 100)
  assert.equal(press(stage, 108).score, 50)
  const grabbed = press(stage, 107.5)
  assert.equal(grabbed.risk.wait, .5)
  const caught = press(grabbed, 108)
  assert.equal(caught.score, 250)
  assert.equal(caught.event.done, false)
  assert.equal(tick(caught, 108.9).mode, 'pit')
  const again = climb(caught, 110)
  assert.equal(action(again, 110.5), 'Tuffati')
  assert.equal(press(again, 110.5).mode, 'dive')
  assert.equal(action(bySinger(110), 110.5), 'Mic Grab')
})

test('Il Mic Grab mantiene i sei secondi della combo e il premio resta indipendente', () => {
  const stage = climb(press({ ...start(), x: .71 }, 117), 118)
  const grabbed = press(stage, 118.5)
  assert.equal(grabbed.combo.until, 123)
  const surf = ride(grabbed, 119)
  const end = [120.2,120.8,121.4].reduce((p,t) => tick(p,t), surf)
  assert.equal(end.score, 840)
})

test('La scivolata a zero punti sospende i comandi e non si ripete sulla stessa pozza', () => {
  const hit = tick(tick(start(), 5), 6.5)
  assert.equal(hit.loss, 0)
  const falling = tick(hit, 6.99, { x: 1, dt: .3, act: true })
  assert.equal(falling.x, hit.x)
  assert.equal(falling.loss, null)
  assert.equal(action(falling), '')
  const free = tick(falling, 7.2)
  assert.equal(free.y, start().y)
  assert.equal(free.score, 0)
  assert.equal(action(free), 'Poga')
  assert.equal(tick(press(free, 7.21), 9).score, 10)
})

test('Il mosher spinge per 0,3 secondi nella direzione della carica, entro i bordi', () => {
  for (const [t, x, dir] of [[14,.5,1],[32,.5,-1],[14,.99,1],[32,.01,-1]]) {
    const time = t + 2.5 + (x - .5) * dir / .58
    const hit = tick(tick({ ...start(), x }, t), time)
    assert.equal(action(press(hit, time + .29)), '')
    const free = tick(hit, time + .3)
    assert.equal(action(free), 'Poga')
    assert.ok((free.x - x) * dir > 0)
    assert.ok(Math.abs(free.x - x) < .2)
    assert.ok(free.x >= 0 && free.x <= 1)
  }
})

test('Un lancio durante il richiamo mantiene il conto della sfida fino alla scadenza', () => {
  const stage = climb(start(), 112.6)
  const hit = tick(stage, 115.6)
  assert.equal(hit.mode, 'recover')
  assert.equal(hit.event.done, false)
  const recovering = press(hit, 116)
  assert.equal(recovering.event, undefined)
  assert.equal(recovering.score, 50)
  assert.equal(tick(recovering, 116.6).mode, 'pit')
})

const frames = (p, from, to, place = q => q, input = {}) => {
  for (let t = from; t <= to; t += .5) p = tick(place(p, t), t, { dt: .5, ...input })
  return p
}

test('Circle pit premia 6 secondi nel cerchio che gira e ferma i pericoli', () => {
  const inside = frames(start(), 18, 23.5, (p, t) => ({ ...p, ...orbit(t) }))
  assert.equal(inside.score, 100)
  assert.ok(inside.event.done)
  assert.ok(!frames(start(), 23, 25).risk)
  assert.equal(frames(start(), 18, 29.5).score, 0)
})

test('Wall of death: dai lati al via, al centro entro 2,5 secondi', () => {
  const waiting = frames({ ...start(), x: .1 }, 66, 72)
  assert.equal(waiting.event.value, .5)
  assert.equal(tick({ ...waiting, x: .5 }, 74.5).score, 100)
  assert.equal(tick({ ...waiting, x: .5 }, 74.6).score, 0)
  assert.equal(frames({ ...start(), x: .5 }, 66, 77.5).score, 0)
  assert.ok(!frames(start(), 67, 70).risk)
})

test('Coro: il microfono torna fuori dal breakdown, una volta per ritornello', () => {
  const first = press(bySinger(84), 84.5)
  assert.equal(first.score, 250)
  assert.ok(first.event.done)
  assert.equal(action(first, 85), 'Tuffati')
  assert.equal(action(bySinger(97), 97.5), 'Tuffati')
  assert.equal(press(climb({ ...start(), x: .71, micAt: 84 }, 128), 128.5).score, 250)
})

test('Accendini premia 5 secondi da fermo, camminare non conta', () => {
  assert.equal(frames(start(), 168, 172.5).score, 100)
  assert.equal(frames(start(), 168, 179.5, q => q, { x: 1 }).score, 0)
})
