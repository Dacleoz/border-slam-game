// Piccole texture disegnate una volta, in coordinate da 0 a 100.
const ink = '#100d15', paper = '#ffebc1', lime = '#dcff18'
// Posa con l'accendino nella mano destra. La punta è relativa al centro, in frazioni del lato.
export const LIGHTER = 9
// Braccia conserte: il pubblico che non si è ancora scaldato.
export const BORED = 10
// Corsa di profilo in quattro tempi, poi la spinta a braccia tese.
export const RUN = 11, PUSH = 15
// Remata da seduti: allungo, presa, tirata, ritorno.
export const ROW = 16
const POSES = 20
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
  const swing = [0, 5, -5, 9, 0, 0, 0, 6, 14, 0, 0][pose] ?? 4
  body()
  face()
  gear()

  // Arto con due segmenti: contorno scuro e colore sopra.
  function limb(points, width, color) {
    const d = 'M' + points.map(p => p.join(' ')).join('L')
    draw(d, null, width + 5)
    draw(d, null, width, color)
  }

  function leg(far, stride) {
    const [knee, foot] = [[[64,79],[72,90]], [[59,84],[43,88]], [[44,85],[27,83]], [[53,85],[50,94]]][stride]
    limb([[far ? 54 : 47,75], knee, foot], 8, far ? '#241d22' : '#4a3a43')
    limb([foot, [foot[0] + (stride === 2 ? 1 : 7), foot[1] + (stride === 2 ? -6 : 0)]], 5, far ? '#3c3036' : paper)
  }

  function arm(far, stride) {
    const from = [far ? 61 : 39, 58]
    const [elbow, hand] = pose === PUSH ? [[far ? 75 : 62, far ? 58 : 66], [far ? 93 : 88, far ? 54 : 64]]
      : [[[30,69],[20,59]], [[40,71],[52,68]], [[56,70],[71,60]], [[42,71],[54,70]]][stride]
    limb([from, elbow, hand], 7, skin)
    dot(...hand, 5.5, ink)
    dot(...hand, 4, skin)
  }

  // Braccia e gambe si alternano: quando una gamba è avanti, il braccio dello stesso lato è indietro.
  function sprinting() {
    const stride = pose === PUSH ? 0 : pose - RUN
    leg(true, (stride + 2) % 4)
    arm(true, (stride + 2) % 4)
    leg(false, stride)
    return () => arm(false, stride)
  }

  // Seduti di fronte: gambe piegate davanti, braccia che si allungano verso il palco e tirano al petto.
  function seated() {
    const [elbow, hand] = [[[20,45],[23,27]], [[17,55],[17,41]], [[15,69],[37,71]], [[17,65],[24,53]]][pose - ROW]
    const mirror = ([x, y]) => [100 - x, y]
    return () => {
      for (const flip of [p => p, mirror]) {
        limb([[43,78], [27,81], [33,92]].map(flip), 9, '#4a3a43')
        limb([[33,92], [25,93]].map(flip), 6, paper)
        limb([[38,58], elbow, hand].map(flip), 7, skin)
        dot(...flip(hand), 6, ink)
        dot(...flip(hand), 4.5, skin)
      }
    }
  }

  function body() {
    const near = pose >= ROW ? seated() : pose >= RUN && sprinting()
    if (!near) limbs()
    draw('M36 49L28 60L35 65L37 62L34 79H66L64 62L68 65L73 59L62 49Z',shirt)
    draw('M42 61L46 58H56L59 63L56 69H54V73H46V69L42 67Z', hero ? paper : hair,0)
    dot(47,64,2.4,ink); dot(54,64,2.4,ink)
    if (pose === BORED) folded()
    if (near) near()
  }

  function limbs() {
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
  }

  // Avambracci incrociati sopra la maglietta.
  function folded() {
    draw('M29 60L61 75L65 67L33 53Z', skin, 2.8)
    draw('M71 60L39 75L35 67L67 53Z', skin, 2.8)
  }

  function armAngle(dir, raised) {
    if (pose === BORED) return .1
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
    if (pose === BORED) {
      draw('M34 31h12m10 0h12',null,3.3)
      draw('M43 47L58 45',null,3.3)
      return
    }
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

// Il protagonista ha un bordo chiaro che lo stacca dalla folla. Serve un po' di margine nel riquadro.
export const HERO = .92
function outlined(c, pose) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 200
  const d = canvas.getContext('2d')
  d.setTransform(2*HERO, 0, 0, 2*HERO, 100*(1-HERO), 100*(1-HERO))
  figure(d, 0, pose)
  const edge = document.createElement('canvas')
  edge.width = edge.height = 200
  const e = edge.getContext('2d')
  e.drawImage(canvas, 0, 0)
  e.globalCompositeOperation = 'source-in'
  e.fillStyle = paper
  e.fillRect(0, 0, 200, 200)
  for (let i = 0; i < 16; i++) c.drawImage(edge, 2.6*Math.cos(i*Math.PI/8), 2.6*Math.sin(i*Math.PI/8), 100, 100)
  c.drawImage(canvas, 0, 0, 100, 100)
}

export function paintFans(scene) {
  const counts = [...Array(7).fill(POSES),3,3,4,3]
  for (const [style, poses] of counts.entries()) {
    const sheet = scene.textures.createCanvas('fan'+style, poses*200, 200)
    const c = sheet.context
    c.scale(2,2)
    for (let pose = 0; pose < poses; pose++) {
      style ? figure(c, style, pose) : outlined(c, pose)
      sheet.add(pose, 0, pose*200, 0, 200, 200)
      c.translate(100,0)
    }
    sheet.refresh()
  }
}

// Pavimento verticale come lo schermo: assi, scotch, oggetti persi e retino ai bordi come in copertina.
export function paintFloor(scene) {
  const W = 780, H = 1120
  const tile = scene.textures.createCanvas('floor', W, H)
  const c = tile.context
  const pick = list => list[Math.floor(Math.random()*list.length)]
  const place = (x, y, angle, paint) => {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    paint()
    c.restore()
  }
  c.fillStyle = '#522524'
  c.fillRect(0,0,W,H)
  for (let y=0;y<H;y+=52) {
    c.fillStyle = pick(['#5a2a2733','#43201f55','#6a302b2b'])
    c.fillRect(0,y,W,52)
    c.fillStyle = '#170f1566'
    c.fillRect(0,y,W,3)
    for(let x=Math.random()*200;x<W;x+=240) c.fillRect(x,y,3,52)
  }
  for(let i=0;i<17000;i++) {
    c.fillStyle = i%2 ? '#f8976024' : '#100d1538'
    c.fillRect(Math.random()*W,Math.random()*H,Math.random()*7,Math.random()*2)
  }
  // Scotch da palco, sempre lontano dal verde dei comandi.
  for (const [x,y,angle,color] of [[250,150,.5,'#ffebc1'],[262,158,-.9,'#ffebc1'],[560,420,-.3,'#d8683a'],[180,640,1.2,'#ffebc1'],[610,820,.2,'#d8683a']])
    place(x,y,angle,() => {
      c.fillStyle = color + '66'
      c.fillRect(-46,-8,92,16)
      c.fillStyle = '#100d1530'
      for (let i=-40;i<46;i+=14) c.fillRect(i,-8,2,16)
    })
  for (let i=0;i<9;i++) place(70+Math.random()*(W-140),120+Math.random()*(H-240),Math.random()*6,() => i%3 ? cup() : shoe())
  halftone()
  tile.refresh()

  function shape(d, fill) {
    const path = new Path2D(d)
    c.fillStyle = fill
    c.fill(path)
    c.strokeStyle = ink + 'cc'
    c.lineWidth = 3
    c.lineJoin = 'round'
    c.stroke(path)
  }
  function cup() {
    shape('M-14 -9L14 -13V13L-14 9Z', '#a8412f')
    shape('M14 -13Q20 0 14 13Q8 0 14 -13Z', '#d9b48c')
  }
  function shoe() {
    shape('M-20 6V-12H-6L2 -4L20 0Q25 6 20 10H-20Z', '#2b2028')
    shape('M-20 10H22V15H-20Z', '#cdb592')
  }
  // Punti sempre più grandi verso i bordi: l'ombra della sala.
  function halftone() {
    c.fillStyle = '#120a12'
    for (let y=0, row=0;y<H+12;y+=11, row++) for (let x=row%2*5.5;x<W+12;x+=11) {
      const d = Math.hypot((x-W/2)/(W*.56),(y-H*.45)/(H*.56))
      const r = Math.min(6.4,(d-.55)*9)
      if (r < .6) continue
      c.beginPath()
      c.arc(x,y,r,0,Math.PI*2)
      c.fill()
    }
  }
}
