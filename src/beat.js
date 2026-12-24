export const PERFECT = .07, GOOD = .13

// Istanti di tutti i battiti. Fra due cambi di tempo la distanza si adatta, così non si accumula ritardo.
export function beatsOf({ tempo, duration }) {
  return tempo.flatMap(([from, bpm], i) => {
    const to = tempo[i + 1]?.[0] ?? duration
    const count = i + 1 < tempo.length ? Math.round((to - from) * bpm / 60) : Math.ceil((to - from) * bpm / 60)
    const gap = i + 1 < tempo.length ? (to - from) / count : 60 / bpm
    return Array.from({ length: count }, (_, n) => from + n * gap)
  })
}

// Primo battito non precedente a time.
export function nextBeat(beats, time) {
  let low = 0, high = beats.length
  while (low < high) {
    const mid = (low + high) >> 1
    if (beats[mid] < time) low = mid + 1
    else high = mid
  }
  return low
}

// Posizione continua: 3.5 è a metà fra il quarto e il quinto battito.
export function pulse(beats, time) {
  const next = Math.max(1, Math.min(beats.length - 1, nextBeat(beats, time)))
  const period = beats[next] - beats[next - 1]
  return { at: next - 1 + (time - beats[next - 1]) / period, period }
}

// grade: 2 Perfetto, 1 Buono, 0 fuori tempo.
export const gradeOf = gap => Math.abs(gap) <= PERFECT ? 2 : Math.abs(gap) <= GOOD ? 1 : 0

export function judge(beats, time) {
  const next = nextBeat(beats, time)
  const gaps = [next - 1, next].filter(i => i in beats).map(i => ({ index: i, gap: time - beats[i] }))
  const { index, gap } = gaps.reduce((a, b) => Math.abs(b.gap) < Math.abs(a.gap) ? b : a)
  return { index, gap, grade: gradeOf(gap) }
}
