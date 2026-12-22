// Piccole texture disegnate una volta, in coordinate da 0 a 100.
const ink = '#100d15', paper = '#ffebc1', lime = '#dcff18'
// Posa con l'accendino nella mano destra. La punta è relativa al centro, in frazioni del lato.
export const LIGHTER = 9
const lighterArm = -2.15
export const lighterTip = { x: (12 - 37 * Math.sin(lighterArm)) / 100, y: (7 + 37 * Math.cos(lighterArm)) / 100 }

function figure(c, style, pose) {
  function draw(d, fill, width = 3, stroke = ink) {
    const path = new Path2D(d)
    if (fill) { c.fillStyle = fill; c.fill(path) }
    if (width) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(path) }
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.lineJoin = c.lineCap = 'round'
  const hero = style === 0
  const singer = style === 10
  const skin = ['#ffbc78','#f78e56','#ac513a','#ef7c55','#dc734e','#ffad69','#9b4a36','#ffae62','#ff9354','#bc704c','#fa9964'][style]
  const hair = [lime,'#ee331a','#ffb768','#352335','#e99b47','#30202b','#f3503b','#ffb01c','#ff2939',ink,'#58f7ec'][style]
  const shirt = [ink,'#301e26','#25202b','#942d27',ink,'#c45636',ink,'#d57c0b','#ee1c29',ink,ink][style]
  const swing = [0, 5, -5, 9, 0, 0, 0, 6, 14, 0][pose]
  body()
  face()
  gear()

  function body() {
    const raised = pose === 3 || pose === 4 || pose === 7
    for (const dir of [-1, 1]) {
      c.save()
      c.translate(50,72)
      c.scale(dir,1)
      c.rotate(-swing * dir * .055)
      draw('M1 0H13L16 17H4Z', '#3c3036')
      draw('M4 14H16L23 19V23H3Z', ink)
      draw('M4 21H22', null, 2.5, paper)
      c.restore()
      c.save()
      c.translate(50 + dir * 12, 57)
      c.scale(dir,1)
      c.rotate(armAngle(dir, raised))
      draw('M-4 0L-5 17L-8 22L-5 29H5L7 22L4 18L5 0Z', skin, 2.8)
      draw('M-5 14H5', null, 5, ink)
      if (raised) draw('M-6 24L-7 34M5 24L6 34',null,4,pose===4 ? lime : skin)
      if (pose === LIGHTER && dir > 0) draw('M-3 26H3V36H-3Z','#e8322a',2)
      c.restore()
    }
    draw('M36 49L28 60L35 65L37 62L34 79H66L64 62L68 65L73 59L62 49Z',shirt)
    draw('M42 61L46 58H56L59 63L56 69H54V73H46V69L42 67Z', hero ? paper : hair,0)
    dot(47,64,2.4,ink); dot(54,64,2.4,ink)
  }

  function armAngle(dir, raised) {
    if (pose === 8) return -1.65 + dir * .4
    if (pose === LIGHTER) return dir > 0 ? lighterArm : -.55
    if (singer) return dir > 0 ? -1.9 + swing * .12 : -1.22
    if (raised) return -2.35
    return pose === 5 ? .75 : -.55 + dir * swing * .09
  }

  function haircut() {
    if (singer) {
      draw('M18 29L30 12L19 12L56 4L82 15L88 43L71 28L57 34L62 21L31 31L40 21Z',ink)
      draw('M19 26L37 12L29 12L57 6L77 13L67 16L60 27L62 17L39 26L45 16Z',hair,0)
      draw('M66 21L73 29M73 19L79 26',null,2,paper)
    } else if ([0,1,4].includes(style)) {
      draw('M26 41L7 28L22 27L8 13L33 18L24 4L46 13L54 1L58 13L85 6L74 20L96 19L72 40L68 26L56 29L59 20L39 33L40 24Z',ink)
      draw('M30 33L15 17L35 22L30 10L47 18L53 8L52 17L75 11L60 23L61 17L44 28L45 20Z',hair,0)
      draw('M72 25L86 21L72 34Z',hair,0)
    } else if (style === 8) {
      draw('M28 27L13 14L32 16L26 3L44 11L51 1L58 12L77 3L72 23L57 19L50 29L46 20Z', hair)
      draw('M34 19L27 12L42 17L49 8L47 20Z',paper,0)
    } else if ([2,6,7].includes(style)) {
      draw('M22 30Q18 7 47 7Q76 5 78 30L61 25L48 29Z',hair)
      draw('M20 24L66 21L88 26L72 32L31 28Z', ink)
      draw('M38 13l7 6m-7 0 7-6', null, 2, paper)
    } else if (style === 9) {
      draw('M23 27Q25 6 49 6Q74 6 76 29',skin)
      draw('M35 15L43 12',null,3,paper)
    } else {
      draw('M21 37Q8 8 47 4Q81 3 79 41L64 22L68 34L51 25L26 40L38 23Z',hair)
      draw('M28 17L40 10L35 15L50 10',null,2,'#ee6640')
    }
  }

  function face() {
    c.save()
    c.translate(50,38)
    c.rotate((hero ? -.09 : .06) + swing * .014)
    c.translate(-50,-38)
    if (style === 3 || style === 5) draw('M23 27Q48 -7 78 30L83 62L64 53L54 64L15 58Z',hair)
    draw('M24 24L40 15L70 20L74 34Q84 29 80 42L72 45L65 54L39 55L29 50L26 43Q14 39 20 33L24 35Z',skin,3.5)
    haircut()
    expression()
    dot(74,44,2.7,paper); dot(74,44,1,ink)
    c.restore()
  }

  function expression() {
    if (pose === 8) {
      draw('M34 30l9 9m-9 0 9-9m14 0 9 9m-9 0 9-9',null,3)
      draw('M42 49Q45 36 59 47L57 50Z',paper,2)
      return
    }
    dot(40,36,2.7,ink); dot(61,36,2.7,ink)
    draw('M33 29l11 5m12-1 11-5',null,3.3)
    if (singer || pose === 7) {
      draw('M36 42L64 40L60 50L50 54L41 51Z',ink)
      draw('M41 42L59 41L56 45H44Z',paper,0)
      draw('M44 50Q49 45 57 49L52 52Z','#ff493e',0)
    } else if (hero || style%2) {
      draw('M37 41L64 40Q53 60 37 41Z',paper,2.3)
      draw('M46 42v5m9-5v5',null,1)
    } else draw('M44 42L58 41Q52 58 44 42Z',ink,2)
  }

  function gear() {
    if (singer) {
      draw('M34 56L49 66L65 56M49 66V73',null,2,paper)
      draw('M76 46L86 52M80 42L88 47',null,3,ink)
    }
    if (style === 7) {
      draw('M30 43L46 50L60 48L70 43L66 59L51 64L34 58Z','#6e2d18')
      draw('M70 46L93 44L91 74L76 76Z','#ffa600')
      draw('M70 46Q64 37 74 37Q83 28 88 37Q98 35 94 46L87 47L83 57L79 48Z',paper,2)
      draw('M80 55L82 68',null,3,paper)
    }
    if (style === 8) {
      draw('M67 56L75 47L80 57L88 53L85 64Z',paper,2)
      draw('M17 51L25 40L30 53L36 56L29 69L18 64Z',skin)
    }
    if (style === 9) {
      draw('M23 31H77L70 43H56L50 36L46 43H31Z',ink)
      draw('M34 38L39 34M59 38L64 34',null,2,paper)
      draw('M34 55L43 56L51 72L59 56L67 55L64 80H35Z','#ffba15')
      draw('M37 68H45M56 68H64M38 75H63',null,3,paper)
    }
    if (pose === 5) {
      draw('M18 61L34 67L40 60L52 72L41 85H22L15 79Z',hair)
      draw('M35 72L81 49L91 45L94 51L85 56L39 78Z',paper,2)
      dot(36,74,5,ink); dot(64,62,4,skin)
    }
    if (pose === 6) {
      draw('M28 64L13 43M70 64L86 40',null,3,paper)
      draw('M13 57V94M87 57V94',null,3)
      draw('M1 60L17 54L27 57L3 62ZM74 56L83 53L98 59L79 59Z','#ffba41',2)
      dot(50,76,23,ink);dot(50,76,20,paper);dot(50,76,18,ink)
      draw('M42 68L58 84M42 84L58 68',null,5,'#f34426')
    }
    if (pose === 4) {
      // Bordo acceso per le mani che possono sostenere il giocatore.
      draw('M4 35l4-7 9 2M83 30l9-2 4 7',null,5,lime)
    }
  }
}

export function paintFans(scene) {
  const counts = [10,10,10,10,10,10,10,3,3,4,3]
  for (const [style, poses] of counts.entries()) {
    const sheet = scene.textures.createCanvas('fan'+style, poses*200, 200)
    const c = sheet.context
    c.scale(2,2)
    for (let pose = 0; pose < poses; pose++) {
      figure(c, style, pose)
      sheet.add(pose, 0, pose*200, 0, 200, 200)
      c.translate(100,0)
    }
    sheet.refresh()
  }
}

export function paintFloor(scene) {
  const tile = scene.textures.createCanvas('floor', 960, 720)
  const c = tile.context
  c.fillStyle = '#522524'
  c.fillRect(0,0,960,720)
  for (let y=0;y<720;y+=48) {
    c.fillStyle = '#170f1544'
    c.fillRect(0,y,960,2)
    for(let x=Math.random()*180;x<960;x+=240) c.fillRect(x,y,2,48)
  }
  for(let i=0;i<19000;i++) {
    c.fillStyle = i%2 ? '#f8976029' : '#100d1538'
    c.fillRect(Math.random()*960,Math.random()*720,Math.random()*7,Math.random()*2)
  }
  c.translate(480,295)
  c.scale(1,.75)
  c.strokeStyle = '#f7915a44'
  c.lineWidth = 6
  c.beginPath()
  c.arc(0,0,200,0,2*Math.PI)
  c.stroke()
  c.lineWidth = 26
  c.stroke(new Path2D('M-100 -120L95 122M-82 128L100 -108'))
  c.setTransform(1,0,0,1,0,0)
  const light = c.createRadialGradient(480,250,10,480,250,500)
  light.addColorStop(0,'#ff553022')
  light.addColorStop(.58,'#290d180f')
  light.addColorStop(1,'#0e0911df')
  c.fillStyle=light
  c.fillRect(0,0,960,720)
  tile.refresh()
}
