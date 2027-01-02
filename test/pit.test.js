import test from 'node:test'
import assert from 'node:assert/strict'
import { start, step, action, hands } from '../src/pit.js'

const on = (index, grade = 2) => ({ index, grade })
const press = (p, time, beat = on(Math.round(time * 100))) => step(p, { time, act: true, held: true, beat })
const move = (p, time, x, y, dt = 1) => step(p, { time, x, y, dt })
const event = extra => ({ done: false, ...extra })

test('Il pogo vale una volta per battito, fuori tempo è un errore', () => {
  const jump = press(start(), 1, on(3, 1))
  assert.deepEqual(jump.move, { name: 'pogo', grade: 1 })
  assert.equal(jump.jump, 1)
  assert.equal(press(jump, 1.05, on(3)).move.name, 'miss')
  assert.equal(press(jump, 1.4, on(4, 0)).move.name, 'miss')
  assert.equal(press(jump, 1.4, on(4, 0)).jump, 1)
  assert.deepEqual(press(jump, 1.7, on(4)).move, { name: 'pogo', grade: 2 })
  assert.equal(move(jump, 1.1, 0, 0).move, undefined)
})

const free = () => ({ ...start(), gate: true })
test('Il palco è chiuso finché la sala non è accesa, poi il pogo sparisce', () => {
  assert.equal(action({ ...start(), y: 0 }), 'Poga')
  assert.equal(action(free()), '')
  assert.equal(action({ ...free(), y: 0 }), 'Sali')
  for (const id of ['chorus', 'dive', 'surf']) assert.equal(action({ ...start(), y: 0, event: event({ id }) }), 'Sali')
  for (const id of ['pogo', 'finale']) assert.equal(action({ ...free(), y: 0, event: event({ id }) }), 'Poga')
})

test('Un evento o una persona da aiutare bloccano il palco, poi si può salire', () => {
  const edge = { ...free(), y: 0 }
  for (const id of ['lighters', 'wall', 'pogo']) assert.notEqual(action({ ...edge, event: event({ id }) }), 'Sali')
  assert.equal(action({ ...edge, event: event({ id: 'pogo', done: true }) }), 'Sali')
  for (const kind of ['surfer', 'fallen']) assert.equal(action({ ...edge, surprise: { kind, x: .9, y: .6 } }), '')
  assert.equal(action({ ...edge, surprise: { kind: 'beer', x: .9, y: .6 } }), 'Sali')
})

test('Con il palco aperto il pulsante torna solo se il mosher è vicino', () => {
  const p = x => ({ ...free(), surprise: { kind: 'mosher', x, y: .57 } })
  assert.equal(action(p(.2)), 'Spallata')
  assert.equal(action(p(-.08)), '')
  assert.equal(press(p(.2), 1).move.name, 'pogo')
})

test('Il palco si raggiunge dal centro e serve una pausa fra salita e tuffo', () => {
  assert.equal(action(move(free(), 1, -1, -1, 3)), '')
  const edge = move(free(), 1, 0, -1, 3)
  assert.equal(action(edge), 'Sali')
  const stage = press(edge, 2)
  assert.equal(stage.move.name, 'stage')
  assert.equal(action(stage), 'Tuffati')
  assert.equal(press(stage, 2.37).mode, 'stage')
  const dive = press(stage, 2.38)
  assert.equal(dive.mode, 'dive')
  assert.equal(action(dive), '')
})

test('Il joystick sposta nelle due direzioni e il palco trattiene entro i bordi', () => {
  const p = step(start(), { time: 1, x: -1, y: 1, aspect: .5, dt: .5 })
  assert.ok(Math.abs(p.x - .345) < .001 && Math.abs(p.y - .88) < .001)
  const edge = { ...free(), y: 0 }
  assert.equal(action({ ...edge, y: .08 }), '')
  for (const x of [.17, .83]) {
    const side = move(press({ ...edge, x }, 2), 3, x < .5 ? -1 : 1, 1)
    assert.deepEqual([side.x, side.y], [x, 0])
  }
})

test('Il tuffo dura 550 ms, poi il surf premia ogni mezzo secondo', () => {
  const dive = press({ ...start(), mode: 'stage' }, .25)
  assert.equal(press(dive, .79).mode, 'dive')
  const ride = press(dive, .8)
  assert.equal(ride.mode, 'surf')
  assert.equal(press(ride, 1.29).move, undefined)
  assert.equal(press(ride, 1.3).move.name, 'surf')
})

test('Seguire le mani porta in fondo alla sala, ignorarle fa cadere', () => {
  const ride = follow => {
    let p = press({ ...start(), mode: 'stage' }, .25), t = .8
    for (p = move(p, t, 0, 0, .02); p.mode === 'surf'; t += 1 / 60) p = move(p, t, follow ? Math.sign(hands(p.y) - p.x) : -1, 0, 1 / 60)
    return p.y
  }
  assert.equal(ride(true), 1)
  assert.ok(ride(false) < .6)
})

test('Accendini: prima si accende, poi il pulsante sparisce', () => {
  const p = { ...start(), event: event({ id: 'lighters' }) }
  assert.equal(action(p), 'Accendi')
  const lit = press(p, 1)
  assert.ok(lit.event.lit)
  assert.equal(action(lit), '')
  assert.equal(action({ ...p, event: { ...lit.event, done: true } }), 'Poga')
})

test('Il microfono c’è solo durante il Coro, a destra, una volta', () => {
  const p = { ...start(), mode: 'stage', x: .6, event: event({ id: 'chorus' }) }
  assert.equal(action(p), 'Mic Grab')
  assert.equal(action({ ...p, x: .599 }), 'Tuffati')
  assert.equal(action({ ...p, event: undefined }), 'Tuffati')
  assert.equal(action({ ...p, event: { ...p.event, done: true } }), 'Tuffati')
  assert.equal(press(p, 5).move.name, 'mic')
  assert.equal(press(p, 5).mode, 'stage')
})

const wall = { ...start(), x: .1, event: event({ id: 'wall', go: 10 }) }
const hold = (p, from, to) => step(press(p, from), { time: to, held: false })

test('Wall of death: si carica dal lato rilasciando sul via', () => {
  assert.equal(action(wall), 'Carica')
  for (const [t, grade] of [[9.95, 2], [10.06, 2], [9.88, 1], [10.12, 1], [10.2, 1], [10.35, 1]]) {
    const p = hold(wall, 9, t)
    assert.equal(p.mode, 'charge')
    assert.equal(p.charge.grade, grade)
  }
  const hit = move(hold(wall, 9, 10), 10.4, 0, 0)
  assert.equal(hit.mode, 'pit')
  assert.equal(hit.x, .5)
  assert.equal(hit.slam, 10.4)
  assert.deepEqual(hit.move, { name: 'slam', grade: 2 })
})

test('Un rilascio sbagliato non carica, ma si può premere di nuovo', () => {
  for (const p of [hold(wall, 9, 9.8), hold(wall, 9, 10.4), hold(wall, 9.7, 10), hold({ ...wall, x: .4 }, 9, 10)]) {
    assert.equal(p.mode, 'pit')
    assert.equal(p.hold, undefined)
  }
  assert.equal(hold(hold(wall, 5, 6), 9, 10).mode, 'charge')
  const planted = step(press(wall, 9), { time: 9.5, held: true, x: 1, dt: .5 })
  assert.equal(planted.x, .1)
})

test('Se l’evento finisce mentre si tiene premuto, il giocatore torna libero', () => {
  const p = step({ ...press(wall, 9), event: undefined }, { time: 12, held: true, x: 1, dt: .1 })
  assert.equal(p.hold, undefined)
})
