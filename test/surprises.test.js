import test from 'node:test'
import assert from 'node:assert/strict'
import { action, start } from '../src/pit.js'
import { play } from '../src/challenges.js'

// Un battito al secondo.
const beats = Array.from({ length: 200 }, (_, i) => i)
const show = (surprises, plan = []) => ({ beats, plan, surprises })
const tick = (p, time, input, s) => play(p, { time, ...input }, s)
const press = (p, time, s) => tick(p, time, { act: true, held: true }, s)
const rich = { ...start(), score: 100, hype: 50 }
const near = p => ({ ...p, x: p.surprise.x, y: p.surprise.y })

const beer = show([{ kind: 'beer', from: 20 }])
test('La birra si annuncia 1,5 secondi prima e colpisce solo chi resta', () => {
  const p = tick(rich, 20, {}, beer)
  assert.equal(p.risk.kind, 'beer')
  assert.equal(tick(p, 21.4, {}, beer).score, 100)
  const slip = tick(p, 21.5, {}, beer)
  assert.deepEqual([slip.score, slip.mode], [80, 'recover'])
  assert.ok(slip.hype < 43)
  assert.equal(tick({ ...p, x: .7 }, 21.5, {}, beer).score, 100)
  assert.equal(action(press(slip, 22, beer)), '')
  const free = tick(slip, 22.2, {}, beer)
  assert.equal(free.mode, 'pit')
  assert.equal(tick(free, 23, {}, beer).score, 80)
  assert.equal(tick(p, 25.5, {}, beer).surprise, undefined)
})

for (const dir of [1, -1]) {
  const s = show([{ kind: 'mosher', from: 20, dir }]) // arriva sul battito 22
  test('Il mosher da ' + (dir > 0 ? 'sinistra' : 'destra') + ' si schiva, colpisce o si respinge a tempo', () => {
    const p = tick(rich, 20, {}, s)
    assert.ok(p.risk.wait > .5 && p.risk.wait < 1.5)
    assert.equal(tick(p, 22, {}, s).score, 100)
    const hit = tick(p, 22.15, {}, s)
    assert.equal(hit.score, 70)
    assert.ok((hit.x - .5) * dir > 0)
    assert.equal(tick({ ...p, y: .7 }, 22.15, {}, s).score, 100)
    for (const t of [21.94, 22, 22.06]) {
      const parry = press(p, t, s)
      assert.deepEqual(parry.deeds.map(d => d.name), ['parry'], 'a ' + t)
      assert.equal(tick(parry, 22.2, {}, s).loss, null)
    }
    assert.deepEqual(press(p, 21.9, s).deeds, []) // Buono non basta
    assert.deepEqual(press({ ...p, y: .7 }, 22, s).deeds, [])
    assert.equal(tick(p, 24.5, {}, s).surprise, undefined)
  })
}

const surfer = show([{ kind: 'surfer', from: 20, to: 40, turn: .3 }]) // atterra sul battito 23
test('Il surfer cade sempre a pochi passi, mai già sopra il giocatore', () => {
  for (const x of [0, .5, 1]) for (const y of [0, .5, 1]) for (const turn of [0, .2, .4, .6, .8]) {
    const { surprise } = tick({ ...rich, x, y }, 20, {}, show([{ kind: 'surfer', from: 20, turn }]))
    const gap = Math.hypot(surprise.x - x, surprise.y - y)
    assert.ok(gap > .13 && gap < .5, [x, y, turn, gap].join())
  }
})

test('Sotto il surfer e a tempo lo si rilancia', () => {
  const p = near(tick(rich, 20, {}, surfer))
  assert.equal(action(p), 'Rilancia')
  assert.deepEqual(press(p, 22, surfer).deeds, [])
  const caught = press(p, 23.1, surfer)
  assert.deepEqual(caught.deeds, [{ name: 'catch', gain: 200 }])
  assert.equal(caught.surprise, undefined)
  assert.equal(caught.stats.good, 1)
})

test('Sotto il surfer senza toccare si viene colpiti', () => {
  const p = near(tick(rich, 20, {}, surfer))
  assert.equal(tick(p, 23.1, {}, surfer).loss, null)
  const hit = tick(p, 23.2, {}, surfer)
  assert.deepEqual([hit.loss, hit.reaction.kind], [20, 'surfer'])
})

test('Il surfer mancato diventa un fan a terra nello stesso punto', () => {
  const p = tick(rich, 20, {}, surfer), down = tick(p, 23.2, {}, surfer)
  assert.equal(down.surprise.kind, 'fallen')
  assert.deepEqual([down.surprise.x, down.surprise.y], [p.surprise.x, p.surprise.y])
  assert.equal(down.loss, null)
})

const fallen = show([{ kind: 'fallen', from: 20, to: 40, turn: .3 }])
test('Due tocchi a tempo rialzano il fan, che entra nella crew', () => {
  const p = near(tick(rich, 20, {}, fallen))
  assert.equal(action(p), 'Rialza')
  const one = press(p, 21, fallen)
  assert.equal(one.surprise.help, 1)
  assert.equal(press(one, 21.05, fallen).surprise.help, 1) // stesso battito
  assert.equal(press(one, 21.5, fallen).surprise.help, 1) // fuori tempo
  const up = press(one, 22, fallen)
  assert.deepEqual([up.crew, up.deeds[0].name, up.surprise], [1, 'rescue', undefined])
  assert.equal(press({ ...one, crew: 3 }, 22, fallen).crew, 3)
})

test('Ignorare il fan a terra fa scendere la Carica una volta sola', () => {
  const p = tick(rich, 20, {}, fallen)
  assert.equal(tick(p, 25.4, {}, fallen).stats.ignored, 0)
  const gone = tick(p, 25.5, {}, fallen)
  assert.equal(gone.stats.ignored, 1)
  assert.equal(Math.round(gone.hype), 44)
  assert.equal(tick(gone, 25.6, {}, fallen).stats.ignored, 1)
})

test('Un evento cancella surfer e fan a terra senza penalità', () => {
  const s = show([{ kind: 'fallen', from: 20, turn: .3 }], [{ id: 'dive', from: 22, to: 34 }])
  const p = tick(tick(rich, 20, {}, s), 22, {}, s)
  assert.equal(p.surprise, undefined)
  assert.equal(tick(p, 26, {}, s).stats.ignored, 0)
  const calm = show([{ kind: 'beer', from: 20 }], [{ id: 'circle', from: 21, to: 33 }])
  assert.equal(tick(tick(rich, 20, {}, calm), 21.6, {}, calm).loss, null)
})

test('La crew assorbe un colpo alla volta, ma non la security', () => {
  const crew = { ...rich, crew: 2 }
  const saved = tick(tick(crew, 20, {}, beer), 21.5, {}, beer)
  assert.deepEqual([saved.crew, saved.loss, saved.mode, saved.score], [1, null, 'pit', 100])
  assert.equal(saved.saved.kind, 'beer')
  assert.equal(tick(saved, 21.6, {}, beer).crew, 1)
  const stage = tick({ ...crew, y: 0, gate: true }, 1, { act: true }, show([]))
  const thrown = tick(stage, 4, {}, show([]))
  assert.deepEqual([thrown.crew, thrown.mode], [2, 'recover'])
})

test('Con qualcuno da aiutare non si sale, sulle mani non arriva nessuno', () => {
  const p = tick(rich, 20, {}, fallen)
  const blocked = tick({ ...p, y: 0, x: .5, gate: true }, 21, { act: true }, fallen)
  assert.deepEqual([blocked.mode, blocked.surprise.kind], ['pit', 'fallen'])
  const flying = tick({ ...rich, mode: 'surf', y: .3, x: .5, lost: 0 }, 20, {}, fallen)
  assert.deepEqual([flying.surprise, flying.stats.ignored], [undefined, 0])
})

test('Chi va aiutato aspetta il momento giusto, anche dopo un evento. Birra e mosher saltano il turno', () => {
  const s = show([{ kind: 'fallen', from: 20, turn: .3 }, { kind: 'beer', from: 21 }], [{ id: 'dive', from: 30, to: 42 }])
  assert.equal(tick({ ...rich, gate: true }, 20, {}, s).surprise, undefined)
  assert.equal(tick(rich, 23, {}, s).surprise.until, 28.5)
  // La birra passata nel frattempo non fa perdere il turno a chi è a terra.
  const beer1 = tick(tick({ ...rich, gate: true }, 21, {}, s), 21.6, {}, s)
  assert.equal(beer1.surprise.kind, 'beer')
  const close = tick({ ...rich, met: 21 }, 25, {}, s)
  assert.equal(close.surprise, undefined) // mancano meno di 6 secondi all'evento
  const after = tick({ ...close, served: 30 }, 43, {}, s)
  assert.equal(after.surprise.kind, 'fallen')
  assert.equal(tick(rich, 22, {}, beer).surprise, undefined)
})

test('Aiutare qualcuno accende due settori', () => {
  const lit = p => p.zones.filter(z => z === 1).length
  assert.equal(lit(press(near(tick(rich, 20, {}, surfer)), 23, surfer)), 2)
  const one = press(near(tick(rich, 20, {}, fallen)), 21, fallen)
  assert.deepEqual([lit(one), lit(press(one, 22, fallen))], [0, 2])
})
