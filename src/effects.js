// Polvere, coriandoli, scosse, suoni e vibrazione: tutto ciò che fa sentire un colpo.
const still = matchMedia('(prefers-reduced-motion: reduce)').matches

export function effects(scene) {
  const bit = scene.textures.createCanvas('bit', 10, 10)
  bit.context.fillStyle = '#fff'
  bit.context.fillRect(1, 1, 8, 8)
  bit.refresh()
  const cloud = (depth, config) =>
    scene.add.particles(0, 0, 'bit', { emitting: false, rotate: { min: 0, max: 360 }, ...config }).setDepth(depth)
  const dust = cloud(5.9, { speed: { min: 30, max: 130 }, angle: { min: 190, max: 350 }, gravityY: 260,
    lifespan: 420, scale: { start: 1, end: 0 }, alpha: .75, tint: [0xc98a63, 0x8f5c48, 0xffebc1] })
  const sparks = cloud(8, { speed: { min: 90, max: 260 }, lifespan: 380, scale: { start: .8, end: 0 }, tint: [0xddff19, 0xffefd7] })
  const debris = cloud(8, { speed: { min: 160, max: 520 }, lifespan: 700, gravityY: 500,
    scale: { start: 1.5, end: .2 }, tint: [0xffebc1, 0xff9d3c, 0xddff19] })
  const confetti = cloud(8.5, { speedX: { min: -70, max: 70 }, speedY: { min: 60, max: 220 }, lifespan: 2600, gravityY: 70,
    scaleX: { min: .4, max: 1 }, scaleY: { min: .8, max: 1.5 }, tint: [0xddff19, 0xffefd7, 0xff9d3c, 0x58f7ec] })
  const spray = cloud(6.1, { speed: { min: 50, max: 190 }, angle: { min: 215, max: 325 }, gravityY: 420,
    lifespan: 520, scale: { start: 1.1, end: .2 }, tint: [0xe9fbff, 0x8fdcdc, 0x58c4c9] })
  let frozen = 0
  return {
    dust: (x, y) => dust.explode(7, x, y),
    spray: (x, y, count = 6) => spray.explode(count, x, y),
    sparks: (x, y) => sparks.explode(12, x, y),
    debris: (x, y) => debris.explode(still ? 14 : 38, x, y),
    confetti(width, count = 60) {
      for (let i = 0; i < 6; i++) confetti.explode(count / 6, width * (i + .5) / 6, -10)
    },
    shake: (power, ms = 220) => { if (!still) scene.cameras.main.shake(ms, power) },
    // Fermo immagine: si blocca solo il disegno, musica e regole continuano.
    freeze: ms => { if (!still) frozen = performance.now() + ms },
    isFrozen: () => performance.now() < frozen
  }
}

const buzzes = { perfect: 18, hit: 60, slam: [40, 30, 120], win: [25, 40, 25] }
let audio, noise

export const feel = {
  silent: false,
  // Il browser permette l'audio solo dopo un tocco.
  unlock() {
    if (!audio) {
      audio = new AudioContext()
      noise = audio.createBuffer(1, audio.sampleRate / 2, audio.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    }
    audio.resume()
  },
  play(name) {
    if (buzzes[name]) navigator.vibrate?.(buzzes[name])
    if (this.silent || audio?.state !== 'running') return
    sounds[name]()
  }
}

function envelope(volume, seconds) {
  const gain = audio.createGain(), t = audio.currentTime
  gain.gain.setValueAtTime(volume, t)
  gain.gain.exponentialRampToValueAtTime(.001, t + seconds)
  gain.connect(audio.destination)
  return gain
}

function thump(from, to, volume, seconds, type = 'sine') {
  const osc = audio.createOscillator(), t = audio.currentTime
  osc.type = type
  osc.frequency.setValueAtTime(from, t)
  osc.frequency.exponentialRampToValueAtTime(to, t + seconds)
  osc.connect(envelope(volume, seconds))
  osc.start(t)
  osc.stop(t + seconds)
}

function crash(cut, volume, seconds) {
  const source = audio.createBufferSource(), filter = audio.createBiquadFilter()
  source.buffer = noise
  filter.type = 'lowpass'
  filter.frequency.value = cut
  source.connect(filter).connect(envelope(volume, seconds))
  source.start()
  source.stop(audio.currentTime + seconds)
}

const sounds = {
  perfect() { thump(170, 55, .5, .14); crash(2600, .16, .07) },
  good() { thump(140, 55, .28, .11) },
  miss() { thump(90, 70, .12, .09, 'square') },
  hit() { crash(900, .5, .22); thump(120, 40, .4, .2) },
  slam() { crash(3800, .7, .48); thump(150, 28, .9, .5) },
  win() { thump(440, 660, .1, .12, 'square'); setTimeout(() => thump(660, 990, .1, .2, 'square'), 110) }
}
