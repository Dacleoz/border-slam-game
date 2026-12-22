import { test } from 'node:test'
import assert from 'node:assert/strict'
import { start, step, action, double, hands } from '../src/pit.js'

const press = (p, t) => step(p, { time: t, act: true })
const move = (p, t, x, y, dt = 1) => step(p, { time: t, x, y, dt })

test('Poga assegna 10 punti una volta per salto, il bonus segue il brano', () => {
  const pit = start()
  assert.equal(action(pit), 'Poga')
  const jump = press(pit, 103.9)
  assert.equal(jump.score, 10)
  assert.equal(press(jump, 104).score, 10)
  const bonus = press(jump, 115)
  assert.equal(bonus.score, 30)
  assert.equal(press(bonus, 126).score, 40)
  assert.deepEqual([103.99, 104, 125.99, 126].map(double), [false, true, true, false])
  assert.deepEqual(start(), pit)
})

test('Il palco si raggiunge dal centro e i punti non si ripetono restando fermi', () => {
  const left = move(start(), 1, -1, -1, 3)
  assert.equal(action(left), 'Poga')
  const edge = move(start(), 1, 0, -1, 3)
  assert.equal(action(edge), 'Sali')
  const stage = press(edge, 2)
  assert.equal(action(stage), 'Tuffati')
  assert.equal(move(stage, 3, 0, -1).score, 50)
  assert.equal(press(stage, 2.1).score, 50)
  const dive = press(stage, 3)
  assert.equal(dive.score, 150)
  assert.equal(dive.mode, 'dive')
  assert.equal(press(dive, 3.2).score, 150)
})

function surf(t) {
  const edge = move(start(), t-2, 0, -1, 3)
  const dive = press(press(edge, t-1), t)
  return move(dive, t + 0.6, 0, 0, 0.02)
}

test('La folla sostiene il surf. Seguirla prolunga la corsa e poi si torna nel pit', () => {
  function ride(t, follow) {
    let p = surf(t)
    assert.equal(p.mode, 'surf')
    for (let i=1; i<=400 && p.mode==='surf'; i++) {
      const dx = follow ? Math.sign(hands(p.y) - p.x) : -1
      p = move(p, t + 0.6 + i/60, dx, 0, 1/60)
    }
    assert.equal(p.mode, 'pit')
    assert.equal(action(p), 'Poga')
    return p.score
  }
  const short = ride(5, false)
  const long = ride(5, true)
  assert.ok(long > short)
  assert.equal(ride(110, true), long * 2)
  assert.equal(start().score, 0)
})

test('Il primo salto è immediato. Si può saltare di nuovo dopo 380 ms', () => {
  const first = press(start(), 0)
  assert.equal(first.score, 10)
  assert.equal(press(first, .379).score, 10)
  assert.equal(press(first, .38).score, 20)
})

test('Il joystick sposta nelle due direzioni e il palco trattiene entro i bordi', () => {
  const p = step(start(), { time: 1, x: -1, y: 1, aspect: .5, dt: .5 })
  assert.ok(Math.abs(p.x - .345) < .001 && Math.abs(p.y - .88) < .001)
  const edge = { ...start(), y: 0 }
  assert.equal(action({ ...edge, y: .08 }), 'Poga')
  for (const x of [.17, .83]) {
    assert.equal(action({ ...edge, x }), 'Sali')
    const side = move(press(edge, 2), 3, x < .5 ? -1 : 1, 1)
    assert.deepEqual([side.x,side.y], [x,0])
  }
})

test('Il tuffo dura 550 ms, poi il surf dà 20 punti ogni mezzo secondo', () => {
  const dive = press({ ...start(), mode: 'stage' }, .25)
  assert.equal(action(dive), '')
  assert.equal(press(dive, .79).mode, 'dive')
  const ride = press(dive, .8)
  assert.equal(ride.mode, 'surf')
  assert.equal(action(ride), '')
  assert.equal(press(ride, 1.29).score, 100)
  assert.equal(press(ride, 1.30).score, 120)
  const right = move(ride, 1, 1, 0, .2)
  assert.ok(Math.abs(right.x - ride.x - .12) < .001)
})

test('Le mani partono al centro e disegnano una curva a destra, poi a sinistra', () => {
  assert.ok(Math.abs(hands(.14)-.5) < .01)
  assert.ok(hands(.32) > .67)
  assert.ok(hands(.72) < .33)
})

test('Il surf tollera un breve vuoto e finisce al fondo della sala', () => {
  const p = surf(3)
  const gap = move({ ...p, x: 0 }, 4, 0, 0, .38)
  assert.equal(gap.mode, 'surf')
  assert.equal(move(gap, 4.01, 0, 0, .01).mode, 'pit')
  assert.equal(press({ ...p, y: 1 }, 5).mode, 'pit')
})

test('Raggiungere il bordo delle mani in tempo salva il surf', () => {
  const p = { ...surf(3), x: hands(.7) - .165, y: .7 - .185*.02, lost: .37 }
  assert.equal(move(p, 4, 0, 0, .02).mode, 'surf')
  assert.equal(move(p, 4, -1, 0, .02).mode, 'pit')
})
