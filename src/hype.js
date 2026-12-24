// La Carica del pubblico, da 0 a 100. Non esiste il game over: si può sempre risalire.
export const START = 20, STEPS = [35, 70]
export const level = hype => STEPS.filter(s => hype >= s).length
export const levels = ['Freddo', 'Caldo', 'In fiamme']

const gains = { miss: -3, help: 1, stage: 2, dive: 5, mic: 6, surf: 1, slam: 4, shove: 1, bump: 3, fall: -3, clash: -1 }
const points = { miss: 0, help: 10, stage: 30, dive: 60, mic: 100, surf: 10, fall: 0, clash: 0 }
const pogo = [null, { hype: 1.5, points: 8 }, { hype: 3, points: 16 }]
const slam = [null, 200, 300]
const shove = [null, 30, 50], bump = [null, 80, 120]
export const EVENT = 400
// Risposte agli imprevisti, palco aperto e giro completo sulle mani.
export const deeds = {
  catch: { points: 100, hype: 8 }, parry: { points: 100, hype: 6 }, rescue: { points: 150, hype: 10 },
  ignored: { points: 0, hype: -6 }, gate: { points: 50, hype: 2 }, ride: { points: 100, hype: 8 }
}
const WON = 18, LOST = -14, HIT = -8

export const worth = ({ name, grade }) =>
  name === 'pogo' ? pogo[grade].points : ({ slam, shove, bump })[name]?.[grade] ?? points[name]
const fuel = ({ name, grade }) => name === 'pogo' ? pogo[grade].hype : gains[name]

// Variazione della Carica in un fotogramma.
export function fuelFor(p, { move, won, lost, hit, done = [] }) {
  let up = won ? WON : 0, down = (lost ? LOST : 0) + (hit ? HIT : 0)
  for (const name of done) {
    if (deeds[name].hype > 0) up += deeds[name].hype
    else down += deeds[name].hype
  }
  const value = move ? fuel(move) : 0
  if (value > 0) up += value
  else down += value
  return { up: up * (p.event?.id === 'finale' ? 2 : 1), down }
}

// Scaldare la sala è facile, tenerla in fiamme no.
const climb = [1, .6, .35]
const cooling = [0, .3, .7]

// calm: durante cerchio, remata, accendini e muro il pubblico non si raffredda.
// tame: la spinta viene solo dal pogo, che da solo non accende il locale. Il ×3 si apre con il resto.
export function hypeAfter(hype, { up, down, dt, intro, idle, calm, tame }) {
  const now = level(hype)
  if (intro) return Math.min(STEPS[0], hype + up) // nel tutorial si può solo salire
  const drop = calm ? 0 : dt * (cooling[now] + (idle ? 1 : 0))
  const top = tame && now < 2 ? STEPS[1] - .1 : 100
  return Math.max(0, Math.min(top, hype + up * climb[now] + down - drop))
}
