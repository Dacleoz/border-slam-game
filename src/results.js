const levels = [[0, 'Nuova leva'], [2500, 'Mosher'], [5500, 'Veterano del pit'], [9000, 'Leggenda del pit']]

export function rank(score) {
  const i = levels.findLastIndex(([min]) => score >= min)
  return { name: levels[i][1], missing: (levels[i + 1]?.[0] ?? score) - score }
}

const key = 'border-slam:atlas-forgotten:best'

export function record(score, storage) {
  try {
    if (storage === undefined) storage = localStorage
    const saved = Number(storage.getItem(key))
    const best = Number.isSafeInteger(saved) ? Math.max(0, saved) : 0
    if (score > best) storage.setItem(key, String(score))
    return { best: Math.max(best, score), improved: score > best }
  } catch {
    return null
  }
}
