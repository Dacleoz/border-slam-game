import test from 'node:test'
import assert from 'node:assert/strict'
import { match } from './players.js'
import { songs as real } from '../../src/songs.js'

export const songs = {
  vero: real[0],
  corto: { id: 'brano corto e veloce', duration: 150, end: 150, tempo: [[.3, 100]] },
  lungo: { id: 'brano lungo e lento', duration: 260, end: 255, tempo: [[.5, 72]] }
}
const seeds = Array.from({ length: 20 }, (_, i) => i)

const rookie = p => assert.equal(p.rank, 'Nuova leva', String(p.score))
const rules = {
  fermo: ['chi non gioca resta al primo grado', rookie],
  raffica: ['cliccare a raffica resta al primo grado', rookie],
  casuale: ['muoversi e cliccare a caso resta al primo grado', rookie],
  metronomo: ['pogare a tempo da fermo resta al primo grado', rookie],
  palco: ['fare solo il giro del palco, senza gli eventi, si ferma a Mosher', p => assert.equal(p.rank, 'Mosher', String(p.score))],
  bravo: ['a tempo e con gli eventi si diventa Leggenda', p => assert.equal(p.rank, 'Leggenda del pit', String(p.score))],
  recupero: ['chi parte male può ancora accendere il finale', p => assert.ok(p.hype >= 70, String(p.hype))]
}

// Ogni file di test chiede solo una parte dei controlli, così Node li esegue in parallelo.
export function balance(name, ...group) {
  const song = songs[name]
  for (const player of group) test(song.id + ': ' + rules[player][0], () => {
    for (const seed of seeds) rules[player][1](match(player, song, seed))
  })
}
