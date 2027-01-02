import { start, action, activeEvent, micLive, stageFree, SIDE, LATE } from './pit.js'
import { play as roundStep } from './challenges.js'
import { gig, INTRO } from './director.js'
import { pulse } from './beat.js'
import { level, levels } from './hype.js'
import { cold, zoneOf, litCount, LIT } from './zones.js'
import { under, HELP } from './surprises.js'
import { rank, record, advice, precision } from './results.js'
import { songs } from './songs.js'
import { feel } from './effects.js'

const $ = s => document.querySelector(s)
const game = $('#game'), menu = $('#menu'), stick = $('#stick'), button = $('#action')
const track = songs[0]
const song = new Audio()
$('#title').textContent = $('#clock span').textContent = track.title
$('#artist').textContent = track.artist
song.preload = 'metadata'
song.src = track.src

let scene, pit, show, playing = false, clock = 0, pending = 0
let pointer, x = 0, y = 0, act = false, held = false
let moved = false, seen
const keys = new Set()
function release() {
  x = y = 0
  pointer = undefined
  $('#stick i').style.transform = ''
}
function steer(e) {
  if (pointer !== e.pointerId) return
  const box = stick.getBoundingClientRect(), r = box.width/2
  // Il pollice fa quasi tutto il raggio: su un joystick piccolo il gesto resta preciso.
  x = (e.clientX - box.left - r) / (r*.95)
  y = (e.clientY - box.top - r) / (r*.95)
  const length = Math.max(1, Math.hypot(x,y))
  x /= length
  y /= length
  $('#stick i').style.transform = 'translate(' + 60*x + '%, ' + 60*y + '%)'
}
stick.onpointerdown = e => {
  if (pointer !== undefined) return
  pointer = e.pointerId
  stick.setPointerCapture(pointer)
  steer(e)
}
stick.onpointermove = steer
stick.onlostpointercapture = e => { if (pointer === e.pointerId) release() }
// Il pulsante distingue pressione e rilascio: serve al Wall of death.
button.onpointerdown = e => {
  button.setPointerCapture(e.pointerId)
  act = held = true
}
button.onpointerup = button.onpointercancel = button.onlostpointercapture = () => { held = false }
button.oncontextmenu = e => e.preventDefault()
button.onclick = e => { if (e.detail === 0) act = true }

function direction() {
  const down = (key, arrow) => Number(keys.has(key) || keys.has(arrow))
  const dx = x || down('KeyD','ArrowRight') - down('KeyA','ArrowLeft')
  const dy = y || down('KeyS','ArrowDown') - down('KeyW','ArrowUp')
  const norm = Math.max(1,Math.hypot(dx,dy))
  return {x:dx/norm, y:dy/norm, walking: dx || dy}
}

// Le cuffie Bluetooth fanno sentire la musica in ritardo: la correzione resta sul telefono.
const syncKey = 'border-slam:sync'
let sync = 0
try { sync = Number(localStorage.getItem(syncKey)) || 0 } catch { /* memoria bloccata */ }
function tune(change) {
  sync = Math.max(-100, Math.min(400, sync + change))
  $('#sync output').textContent = (sync > 0 ? '+' : '') + sync + ' ms'
  try { localStorage.setItem(syncKey, String(sync)) } catch { /* vale solo per questa partita */ }
}
tune(0)
cold().forEach(() => $('#zones').append(document.createElement('i')))
$('#earlier').onclick = () => tune(-20)
$('#later').onclick = () => tune(20)

// L'orologio del lettore avanza a scatti: lo si segue in modo fluido.
function now(dt) {
  clock += dt
  const gap = song.currentTime - clock
  clock += Math.abs(gap) > .1 ? gap : gap*.1
  return Math.max(0, clock - sync/1000)
}

function message(id, text) {
  const node = $(id)
  if (node.textContent !== text) node.textContent = text
}

function shout(title, detail = '', tone = '') {
  const node = $('#shout')
  node.className = tone
  node.children[0].textContent = title
  node.children[1].textContent = detail
  node.getAnimations().forEach(a => a.cancel())
  node.animate([
    { opacity: 0, scale: 1.7 }, { opacity: 1, scale: .95, offset: .1 }, { opacity: 1, scale: 1, offset: .15 },
    { opacity: 1, scale: 1, offset: .8 }, { opacity: 0, scale: 1.05 }
  ], { duration: detail ? 1500 : 900, easing: 'ease-out' })
}

// Pericoli in rosso. Surfer e fan da aiutare hanno già il loro suggerimento.
function warning(risk) {
  if (risk?.kind === 'security') return 'Security! ' + Math.ceil(risk.wait) + 's'
  if (risk?.kind === 'beer') return 'Evita la birra!'
  if (risk?.kind === 'mosher') return risk.dir > 0 ? 'Mosher → Schiva o respingi' : '← Mosher! Schiva o respingi'
  return ''
}

// A che punto sei. Accanto a un suggerimento restano solo i numeri: tutto sta su una riga.
function callText(p, time, short, count) {
  const { event } = p
  if (!event && p.gate) return short ? '' : 'Palco aperto!'
  if (!event) return (short ? '' : 'Accendi la sala ') + litCount(p.zones) + '/' + p.zones.length
  if (event.done || event.lost) return (event.done ? '✓' : '✗') + (short ? '' : ' ' + event.title)
  const secs = Math.max(0, Math.ceil((event.go ?? event.to) - time)) + 's'
  if (event.id === 'wall') return count || time > event.go ? '' : (short ? '' : 'VIA fra ') + secs
  const progress = event.goal > 1 ? Math.floor(event.value) + (event.unit === '%' ? '%' : '/' + event.goal + (event.unit ?? '')) : ''
  return [short ? '' : event.task, progress && progress + ' ·', secs].filter(Boolean).join(' ')
}

function wallTip(p, count) {
  if (p.hold !== undefined) return count === GO ? 'Rilascia!' : 'Tieni premuto fino al VIA!'
  return Math.abs(p.x - .5) > SIDE ? 'Tieni premuto Carica' : 'Corri a un lato!'
}

// Dai bordi laterali non si sale: serve prima spostarsi verso il centro.
function stageTip(p) {
  if (p.y >= .08) return '↑ Corri al palco!'
  return p.x < .5 ? 'Vai al centro →' : '← Vai al centro'
}

function lesson(p) {
  if (!moved) return 'Trascina il joystick per muoverti'
  const hits = p.stats.perfect + p.stats.good
  return hits < 3 ? 'Poga quando l’anello si chiude' : 'Accendi la sala e apri il palco'
}

// Verde e rosso non bastano: ogni imprevisto dice cosa fare.
function surpriseTip(p) {
  const { surprise } = p
  if (surprise?.kind === 'surfer') return under(p, 'surfer') ? 'Tocca quando l’anello si chiude!' : 'Surfer! Corri sotto l’ombra'
  if (surprise?.kind === 'fallen') return under(p, 'fallen') ? 'Rialzalo a tempo ' + surprise.help + '/' + HELP : 'Fan a terra: aiutalo! ' + Math.ceil(p.risk?.wait ?? 0) + 's'
  return ''
}

const spins = { 1: 'Ruota l’analogico ↻', [-1]: 'Al contrario ↺' }
const directions = ['up', 'right', 'down', 'left']
const cheers = { wall: 'SLAM!', circle: 'SLAM!', rowing: 'Terra!' }
function rowingTip({ ring }) {
  if (ring.down) return 'Ti ripescano!'
  return { sit: 'Tutti seduti!', row: 'Giù e su a tempo', wave: 'Onda! Segui la freccia', sprint: 'Più veloce: su e giù!', bump: 'In piedi sul battito!' }[ring.phase]
}

function circleTip({ ring }) {
  if (ring.down) return 'Il gruppo ti rialza!'
  if (ring.phase === 'shove') return 'Spingi verso la freccia!'
  if (ring.phase === 'bump') return 'Spallata sul battito!'
  return ring.phase === 'sprint' && ring.way > 0 ? 'Più veloce ↻' : spins[ring.way]
}

// Il gesto da fare compare anche attorno al joystick.
function stickCue({ ring, event }) {
  if (!ring || ring.down || ring.phase === 'bump' || ring.phase === 'sit') return ''
  if (ring.phase === 'wave') return directions[event.moves[ring.next - 4]] ?? 'row'
  if (ring.phase === 'shove') return directions[event.moves[ring.next]] ?? ''
  if (event.id === 'rowing') return 'row'
  return ring.way > 0 ? 'cw' : 'ccw'
}

function tip(p, time, label, count) {
  if (p.mode === 'circle') return circleTip(p)
  if (p.mode === 'rowing') return rowingTip(p)
  const event = activeEvent(p)
  if (time < INTRO && p.mode === 'pit' && !p.gate) return lesson(p)
  if (event === 'wall' && p.mode === 'pit') return wallTip(p, count)
  if (event === 'lighters' && p.event.lit) return 'Resta fermo…'
  if (p.mode === 'surf' || p.mode === 'dive') return 'Segui le mani verdi!'
  if (p.mode === 'stage' && micLive(p) && label !== 'Mic Grab') return 'Microfono →'
  if (p.mode !== 'pit') return ''
  const climb = stageFree(p) && ['', 'Spallata'].includes(label)
  return surpriseTip(p) || (climb ? stageTip(p) : '')
}

// Conto alla rovescia del muro, un numero per battito. Il VIA resta finché si può rilasciare.
const GO = 'VIA!'
function countdown(event, time, period) {
  if (event?.id !== 'wall' || event.done || event.lost) return
  const left = (event.go - time) / period
  if (left <= 3 && time <= event.go + LATE) return left > 0 ? String(Math.ceil(left)) : GO
}

function showCount(count = '') {
  const node = $('#count')
  if (node.textContent === count) return
  node.textContent = count
  node.className = count === GO ? 'go' : ''
  node.getAnimations().forEach(a => a.cancel())
  if (count) node.animate([{ opacity: 0, scale: 1.5 }, { opacity: 1, scale: 1 }], { duration: 130, easing: 'ease-out' })
}

function news(p, time) {
  const { event, outcome } = p, mood = level(p.hype)
  if (event && event.from !== seen.event) {
    seen.event = event.from
    shout(event.title, event.task)
  }
  if (outcome && outcome.time !== seen.outcome) {
    seen.outcome = outcome.time
    if (outcome.won) shout(cheers[outcome.id] ?? 'Grande!', '+' + p.prize + ' · la Carica sale', 'won')
    else shout('Mancato!', 'La Carica scende', 'lost')
  } else if (mood > seen.mood && time - (seen.moods[mood] ?? -99) > 15) {
    // Intorno a una soglia la Carica oscilla: l'annuncio non va ripetuto di continuo.
    seen.moods[mood] = time
    shout(levels[mood] + '!', 'Punti ×' + (mood + 1), 'won')
  }
  seen.mood = mood
  // Le prime due volte si spiega a cosa serve la sala accesa.
  if (p.gate && !seen.gate && !event && (seen.gates = (seen.gates ?? 0) + 1) < 3) shout('Palco aperto!', 'Sali, tuffati e vola', 'won')
  seen.gate = p.gate
  if (p.ring && seen.way && p.ring.way !== seen.way) shout('Cambio!', 'Gira al contrario')
  seen.way = p.ring?.way
}

function hud(time, duration, period) {
  const label = action(pit), mood = level(pit.hype), count = countdown(pit.event, time, period)
  const text = pit.hold === undefined ? label : count === GO ? 'Rilascia!' : 'Tieni…'
  if (button.textContent !== text) button.textContent = text
  if (button.hidden === !!label) button.hidden = !label
  const danger = warning(pit.risk), hint = danger || tip(pit, time, label, count)
  message('#tip', hint)
  $('#tip').className = danger ? 'danger' : ''
  message('#call', callText(pit, time, !!hint, count))
  const cue = stickCue(pit)
  if ((stick.dataset.cue ?? '') !== cue) stick.dataset.cue = cue
  const here = zoneOf(pit.x, pit.y)
  pit.zones.forEach((heat, i) => {
    const node = $('#zones').children[i]
    node.className = (heat >= LIT ? 'lit' : '') + (i === here ? ' here' : '')
    node.style.setProperty('--heat', heat.toFixed(2))
  })
  message('#mood', levels[mood])
  message('#times', '×' + (mood + 1))
  $('#hype').dataset.level = mood
  $('#hype').ariaValueNow = Math.round(pit.hype)
  $('#hype .fill').style.transform = 'scaleX(' + pit.hype/100 + ')'
  const rest = Math.max(0, Math.ceil(duration-time))
  message('time', Math.floor(rest/60)+':'+String(rest%60).padStart(2,'0'))
  message('#score', String(pit.score))
  $('#elapsed').style.transform = 'scaleX(' + Math.min(1, time/duration) + ')'
  showCount(count)
  news(pit, time)
}

function tick(dt, aspect) {
  const time = playing ? now(dt) : Math.max(0, clock - sync/1000)
  const beat = pulse(show.beats, time), over = time >= show.end
  if (!playing) return { p: pit, time, beat, over, idle: true }
  const dir = direction()
  if (dir.walking) moved = true
  pit = roundStep(pit, {time, dt, aspect, ...dir, act, held: held || keys.has('Space')}, show)
  act = false
  hud(time, song.duration, beat.period)
  return { p: pit, time, beat, over, show, walking: dir.walking }
}

function stop() {
  playing = false
  pending++
  song.pause()
  scene?.scene.pause()
  release()
  act = held = false
  keys.clear()
}

function open(id) {
  $('dialog[open]')?.close()
  if (id) $(id).showModal()
}

function home() {
  stop()
  open()
  game.hidden = $('#pause').hidden = true
  menu.hidden = false
  $('#fullscreen').hidden = !document.fullscreenEnabled
}

function pause() {
  if (!playing) return
  stop()
  open('#break')
}

function finish() {
  if (!playing) return
  stop()
  message('time', '0:00')
  $('#elapsed').style.transform = 'scaleX(1)'
  const { stats, hype, score } = pit
  const { name, missing } = rank(score, show.end)
  const result = record(score, track.id)
  message('#end h2', level(hype) === 2 ? 'Locale in fiamme!' : 'Fine concerto')
  message('#final', String(score))
  message('#rank', name)
  message('#won', stats.won.length + '/' + show.plan.length)
  message('#precision', precision(stats) + '%')
  message('#streak', String(stats.best))
  message('#advice', advice(stats, hype))
  message('#next', missing ? 'Al prossimo grado mancano ' + missing + ' punti' : 'Grado massimo raggiunto!')
  message('#best', result ? (result.improved ? 'Nuovo record personale!' : 'Record personale · ' + result.best) : '')
  open('#end')
}

function prepare(resume) {
  if (!resume) {
    const seed = import.meta.env.DEV && new URLSearchParams(location.search).get('seed')
    pit = start()
    show = gig(track, seed ? Number(seed) : Math.random() * 2**32)
    clock = 0
    moved = false
    seen = { mood: 0, moods: [] }
    showCount()
    song.currentTime = 0
  }
  open('#loading')
  $('#retry').hidden = true
  message('#loading h2', 'Si va in scena…')
  message('#status', 'Caricamento del concerto')
  menu.hidden = $('#fullscreen').hidden = true
  game.hidden = $('#pause').hidden = false
}

const sideways = matchMedia('(orientation: landscape) and (max-height: 520px)')
const engine = import('./show.js')
let loading
const load = () => loading ??= engine.then(m => m.concert($('#venue'), tick))
async function play(resume = false) {
  const request = ++pending
  feel.unlock()
  prepare(resume)
  try {
    const [stage] = await Promise.all([load(), song.play()])
    if (pending !== request) return
    scene = stage
    scene.scene.resume()
    open()
    playing = true
    if (document.hidden || sideways.matches) pause()
  } catch (error) {
    if (pending !== request) return
    console.error(error)
    stop()
    message('#loading h2', 'Concerto interrotto')
    message('#status', 'Controlla la connessione e riprova.')
    $('#retry').hidden = false
  }
}

// Mentre si guardano le slide si preparano scena e musica. Un errore di caricamento lo mostra play().
const slides = $('#slides')
const lastSlide = () => slides.scrollLeft + slides.clientWidth*1.5 > slides.scrollWidth
function enter() {
  prepare()
  song.preload = 'auto'
  load().catch(() => {})
  open('#guide')
  slides.scrollLeft = 0
}

song.onended = finish
$('#sound').onclick = () => {
  song.muted = feel.silent = !song.muted
  $('#sound').classList.toggle('muted',song.muted)
  $('#sound').ariaLabel = song.muted ? 'Attiva audio' : 'Disattiva audio'
}
$('#fullscreen').onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
}
document.onfullscreenchange = () => {
  $('#fullscreen').ariaLabel = document.fullscreenElement ? 'Esci da schermo intero' : 'Schermo intero'
}
$('#fullscreen').hidden = !document.fullscreenEnabled
slides.onscroll = () => message('#go', lastSlide() ? 'Inizia' : 'Avanti')
$('#go').onclick = () => lastSlide() ? play() : slides.scrollBy({ left: slides.clientWidth, behavior: 'smooth' })
$('#pause').onclick = pause
$('#resume').onclick = () => play(true)
$('#start').onclick = enter
$('#skip').onclick = $('#again').onclick = () => play()
$('#retry').onclick = () => location.reload()
document.querySelectorAll('.back').forEach(b => b.onclick = home)
for (const modal of document.querySelectorAll('dialog')) {
  modal.oncancel = e => { e.preventDefault(); modal.id === 'break' ? play(true) : home() }
}
document.onvisibilitychange = () => { if (document.hidden) pause() }
sideways.onchange = () => { if (sideways.matches) pause() }
window.addEventListener('blur', pause)
// La tastiera serve solo per le prove su PC.
window.onkeydown = e => {
  if (!playing) return
  if (e.code==='Escape' || e.code==='KeyP') { e.preventDefault(); pause(); return }
  if (e.code==='Space') { e.preventDefault(); if (!e.repeat && !button.hidden) act = true }
  keys.add(e.code)
}
window.onkeyup = e => keys.delete(e.code)
