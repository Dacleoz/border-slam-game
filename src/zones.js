// Il pubblico è diviso in 6 settori, 2 colonne per 3 righe. Ognuno va da 0 (spento) a 1 (acceso).
const COLS = 2, ROWS = 3
export const LIT = .99

const cell = (v, n) => Math.max(0, Math.min(n - 1, Math.floor(v * n)))
export const zoneOf = (x, y) => cell(x, COLS) + COLS * cell(y, ROWS)
export const cold = () => Array(COLS * ROWS).fill(0)
export const centre = i => ({ x: (i % COLS + .5) / COLS, y: (Math.floor(i / COLS) + .5) / ROWS })
export const allLit = zones => zones.every(z => z >= LIT)
export const litCount = zones => zones.filter(z => z >= LIT).length

// Accende i settori a partire dal più vicino. Con un valore negativo li spegne a partire dal più lontano.
export function light(zones, { x, y }, amount) {
  const next = [...zones], far = i => Math.hypot(centre(i).x - x, centre(i).y - y)
  const order = zones.map((_, i) => i).sort((a, b) => (far(a) - far(b)) * Math.sign(amount))
  let left = Math.abs(amount)
  for (const i of order) {
    const part = Math.min(left, amount > 0 ? 1 - next[i] : next[i])
    next[i] += part * Math.sign(amount)
    left -= part
  }
  return next
}
