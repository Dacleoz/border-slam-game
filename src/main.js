import { start, action, double, micLive, callDuration } from './pit.js'
import { play as roundStep, bonusAt, wallGo } from './challenges.js'
import { rank, record } from './results.js'

const $ = s => document.querySelector(s)
const game = $('#game'), menu = $('#menu'), stick = $('#stick'), button = $('#action')
const song = new Audio()
const live = import.meta.env.DEV
if (live) {
  song.preload = 'metadata'
  song.src = '/prova/brano.mp3'
} else {
  $('.track').textContent = 'Anteprima senza audio'
  $('#clock span').textContent = 'Anteprima'
  $('#sound').hidden = true
}

let scene, pit, playing = false, demoTime = 0, pending = 0
let pointer, x = 0, y = 0, act = false
const keys = new Set()
function release() {
  x = y = 0
  pointer = undefined
  $('#stick i').style.transform = ''
}
function steer(e) {
  if (pointer !== e.pointerId) return
  const box = stick.getBoundingClientRect(), r = box.width/2
  x = (e.clientX - box.left - r) / (r*.68)
  y = (e.clientY - box.top - r) / (r*.68)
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
button.onpointerdown = () => { act = true }
button.onclick = e => { if (e.detail === 0) act = true }

function direction() {
  const down = (key, arrow) => Number(keys.has(key) || keys.has(arrow))
  const dx = x || down('KeyD','ArrowRight') - down('KeyA','ArrowLeft')
  const dy = y || down('KeyS','ArrowDown') - down('KeyW','ArrowUp')
  const norm = Math.max(1,Math.hypot(dx,dy))
  return {x:dx/norm, y:dy/norm, walking: dx || dy}
}

function message(id, text) {
  const node = $(id)
  if (node.textContent !== text) node.textContent = text
}

function warning(risk) {
  if (!risk) return ''
  if (risk.kind === 'security') return 'Security! ' + Math.ceil(risk.wait) + 's'
  if (risk.kind === 'beer') return 'Evita la birra!'
  return risk.dir > 0 ? 'Mosher →' : '← Mosher'
}

function callText(event, time) {
  if (!event) return ''
  if (event.done) return '✓ ' + event.title + '  +' + bonusAt(event.at)
  const secs = Math.ceil(event.at + callDuration - time)
  const progress = event.goal > 1 ? ' ' + Math.floor(event.value) + '/' + event.goal : ''
  return event.title + '  ·  ' + event.task + progress + (event.unit ?? '') + '  ·  ' + secs + 's'
}

function comboText({combo, mode}, time, label) {
  if (!combo) return ''
  const next = { pit: 'Sali', stage: label }[mode] || 'Surf ' + combo.rides + '/3'
  return 'Combo ' + Math.ceil(combo.until - time) + 's\n' + next
}

function tip(time, label) {
  const { event } = pit
  if (event?.task === 'Carica al centro' && !event.done)
    return time < event.at + wallGo ? 'Aspetta ai lati…' : 'VIA! Carica al centro!'
  if (pit.mode === 'surf' || pit.mode === 'dive') return 'Segui le mani verdi!'
  if (pit.mode === 'stage' && micLive(pit, time) && label !== 'Mic Grab') return 'Microfono →'
  return ''
}

function hud(time, duration) {
  const label = action(pit, time)
  if (button.textContent !== label) {
    button.textContent = label
    button.hidden = !label
  }
  message('#tip', tip(time, label))
  if ($('#bonus').hidden === double(time)) $('#bonus').hidden = !double(time)
  message('#warning', warning(pit.risk))
  message('#call', callText(pit.event, time))
  message('#combo', comboText(pit, time, label))
  const countdown = Math.max(0, Math.ceil(duration-time))
  const display = Math.floor(countdown/60)+':'+String(countdown%60).padStart(2,'0')
  if ($('time').textContent !== display) $('time').textContent = display
  if ($('#score').textContent !== String(pit.score)) $('#score').textContent = pit.score
  $('#elapsed').style.transform = 'scaleX(' + time/duration + ')'
}

function tick(dt, aspect) {
  if (!playing) return { p: pit, time: live ? song.currentTime : demoTime }
  if (!live) demoTime += dt
  const time = live ? song.currentTime : demoTime
  const duration = live ? song.duration : 207
  const dir = direction()
  pit = roundStep(pit, {time, dt, aspect, ...dir, act})
  act = false
  hud(time, duration)
  if (!live && time>=duration) finish()
  return { p: pit, time, walking: dir.walking }
}

function stop() {
  playing = false
  pending++
  song.pause()
  scene?.scene.pause()
  release()
  act = false
  keys.clear()
}

function show(id) {
  $('dialog[open]')?.close()
  if (id) $(id).showModal()
}

function home() {
  stop()
  show()
  game.hidden = $('#pause').hidden = true
  menu.hidden = false
  $('#fullscreen').hidden = !document.fullscreenEnabled
}

function pause() {
  if (!playing) return
  stop()
  show('#break')
}

function finish() {
  if (!playing) return
  stop()
  $('time').textContent = '0:00'
  $('#elapsed').style.transform = 'scaleX(1)'
  $('output').textContent = pit.score
  const {name, missing} = rank(pit.score)
  const result = record(pit.score)
  message('#rank', name)
  message('#next', missing ? 'Al prossimo grado mancano ' + missing + ' punti' : 'Grado massimo raggiunto!')
  message('#best', result ? (result.improved ? 'Nuovo record personale!' : 'Record personale · ' + result.best) : '')
  show('#end')
}

function prepare(resume) {
  if (!resume) {
    pit = start()
    demoTime = 0
    if (live) song.currentTime = 0
  }
  show('#loading')
  $('#retry').hidden = true
  $('#loading h2').textContent = 'Si va in scena…'
  $('#status').textContent = 'Caricamento del concerto'
  menu.hidden = $('#fullscreen').hidden = true
  game.hidden = $('#pause').hidden = false
}

const engine = import('./show.js')
let loading
async function play(resume = false) {
  const request = ++pending
  prepare(resume)
  try {
    loading ??= engine.then(m => m.concert($('#venue'), tick))
    const [stage] = await Promise.all([loading, live && song.play()])
    if (pending !== request) return
    scene = stage
    scene.scene.resume()
    show()
    playing = true
    if (document.hidden) pause()
  } catch {
    if (pending !== request) return
    stop()
    $('#loading h2').textContent = 'Concerto interrotto'
    $('#status').textContent = song.error ? 'Verifica che il PC abbia l’MP3 di Atlas Forgotten.' : 'Controlla la connessione e riprova.'
    $('#retry').hidden = false
  }
}

song.onended = finish
$('#sound').onclick = () => {
  song.muted = !song.muted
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
$('#help').onclick = () => show('#guide')
$('.close').onclick = () => show()
$('#pause').onclick = pause
$('#resume').onclick = () => play(true)
$('#start').onclick = $('#again').onclick = () => play()
$('#retry').onclick = () => location.reload()
document.querySelectorAll('.back').forEach(b => b.onclick = home)
for (const modal of document.querySelectorAll('dialog:not(#guide)')) {
  modal.oncancel = e => { e.preventDefault(); modal.id === 'break' ? play(true) : home() }
}
document.onvisibilitychange = () => { if (document.hidden) pause() }
window.addEventListener('blur', pause)
window.onkeydown = e => {
  if (!playing) return
  if (e.code==='Escape' || e.code==='KeyP') { e.preventDefault(); pause(); return }
  if (e.code==='Space') { e.preventDefault(); if (!e.repeat && !button.hidden) act = true }
  keys.add(e.code)
}
window.onkeyup = e => keys.delete(e.code)
