import { STEPS } from './hype.js'

// Soglie in punti per secondo di musica, così valgono per brani di qualsiasi durata.
const levels = [[0, 'Nuova leva'], [35, 'Mosher'], [96, 'Veterano del pit'], [118, 'Leggenda del pit']]

export function rank(score, seconds) {
  const scale = levels.map(([rate, name]) => [Math.round(rate * seconds / 100) * 100, name])
  const i = scale.findLastIndex(([min]) => score >= min)
  return { name: scale[i][1], missing: (scale[i + 1]?.[0] ?? score) - score }
}

export const precision = ({ perfect, good, miss }) => {
  const taps = perfect + good + miss
  return taps ? Math.round(100 * (perfect + good) / taps) : 0
}

const tips = {
  circle: 'Nel Circle pit ruota l’analogico con costanza, poi spingi verso la freccia sul battito.',
  rowing: 'Nella Remata un movimento per battito: giù, su, giù, su. Poi accelera.',
  pogo: 'In Tutti nel pit conta il tempo, non la velocità.',
  lighters: 'Agli Accendini premi Accendi, poi lascia il joystick.',
  wall: 'Al Wall of death tieni premuto e rilascia proprio sul VIA.',
  chorus: 'Al Coro sali dal centro, poi vai a destra dal cantante.',
  dive: 'Allo Stage dive il palco è già aperto: corri subito a salire.',
  surf: 'Nel crowd surfing segui le mani verdi.',
  finale: 'Nell’Ultimo giro servono 12 pogo a tempo: concentrati sull’anello.'
}

// Un solo consiglio, il più utile per la prossima partita.
export function advice(stats, hype) {
  if (precision(stats) < 50) return 'Poga quando l’anello si chiude: ogni errore spegne un settore.'
  if (stats.lost.length) return tips[stats.lost.at(-1)]
  if (stats.ignored > 1) return 'Corri dai fan a terra: rialzarli ti dà una crew che ti copre.'
  if (hype < STEPS[1]) return 'Accendi i sei settori, sali e resta sulle mani fino in fondo alla sala.'
  return 'Tutti gli eventi riusciti. Ora punta ai Perfetto!'
}

// La versione 4 separa i nuovi punti da quelli dei regolamenti precedenti.
export function record(score, song, storage) {
  const key = 'border-slam:' + song + ':v4:best'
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
