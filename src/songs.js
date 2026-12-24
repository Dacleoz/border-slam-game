// Per aggiungere un brano basta una voce qui: gli eventi li decide la regia (director.js).
// tempo: [istante di un battito, BPM percepiti] a ogni cambio di velocità.
// end: fine della musica, prima dell'eventuale silenzio in coda al file.
export const songs = [{
  id: 'atlas-forgotten',
  title: 'Atlas Forgotten',
  artist: 'Eyes of Noah',
  src: 'songs/Eyes of Noah - Atlas Forgotten - Atlas Forgotten.mp3',
  duration: 207,
  end: 203.5,
  tempo: [[.096, 85.5], [16.934, 84.5], [40.36, 85.5], [65.626, 84.5],
    [99.705, 85], [113.823, 85.5], [136.283, 84.5], [170.361, 85.5]]
}]
