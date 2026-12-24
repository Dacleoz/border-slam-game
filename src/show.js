import Phaser from 'phaser'
import { paintFans, paintFloor, HERO, LIGHTER, BORED, RUN, PUSH, ROW, lighterTip } from './art.js'
import { zoneOf, centre, LIT } from './zones.js'
import { action, hands, micEdge, micLive, stageFree, SIDE } from './pit.js'
import { oval, spot, lap, beatIn, shoveBeats } from './circle.js'
import { seat, strokes, strokeBeats } from './rowing.js'
import { arrows } from './gesture.js'
import { spill, reach, under, HELP } from './surprises.js'
import { level } from './hype.js'
import { effects, feel } from './effects.js'

const lime = 0xddff19, PACK = 22, red = 0xff4026
const wave = Math.sin
const unit = n => Phaser.Math.Clamp(n,0,1)
const BIG = 1.3 // il protagonista rispetto al pubblico
const TURN = 2 * Math.PI
// Colore del pubblico secondo il calore della sua zona, da freddo ad acceso. Mai chiaro come il protagonista.
const heats = [0x8b7488, 0x9c7480, 0xb27a72, 0xd08c74, 0xf6ab80]
const heatTint = heat => heats[Math.min(4,Math.round(heat*4))]
const shadow = 0x3d2c3c
const active = (e,id) => e?.id===id && !e.done && !e.lost
// Il gruppo del Circle pit: branchi irregolari con dei vuoti in mezzo. a è la distanza dal giocatore lungo l'ovale.
const herd = [3,4,2,5,3,5].flatMap((count,cluster) => Array.from({length:count},(_,rank) => ({cluster,rank,last:count-1})))
  .map((m,i) => ({...m, a:.34+i*.17+m.cluster*.38, lane:[1.04,.84,1.17,.93,1.1][(i*3+m.cluster)%5]}))

// I posti sulla nave, dalla prua verso il palco alla poppa. Il giocatore è al centro della terza fila.
const benches = [[-.5,.5],[-1.5,-.5,.5,1.5],[-2,-1,1,2],[-1.5,-.5,.5,1.5],[-1.5,-.5,.5,1.5],[-1.5,-.5,.5,1.5]]
  .flatMap((row,r) => row.map(u => ({u,r,x:seat.x+u*.155,y:seat.y+(r-2)*.128})))
// Corpo in avanti (-1) o tirato indietro (1). I colpi cadono sui battiti, nello sprint raddoppiano.
const heave = n => n<1.5 || n>15.4 ? 0 : n<11 ? -Math.cos(Math.PI*n)*(n>6.5 && n<10.5 ? .35 : 1) : Math.cos(TURN*(n-11))
// Inclinazione della nave sulle onde, verso il lato della freccia.
const list = (e,n) => strokeBeats.slice(4).reduce((sum,b,i) => sum+arrows[e.moves[i]][0]*Math.exp(-(((n-b)/.5)**2)),0)

export function concert(parent, tick) {
  return new Promise((ready, fail) => {
    const scene = {
      preload() {
        this.load.on('loaderror', () => fail(new Error('Palco non disponibile')))
        this.load.image('stage', './stage.webp')
      },
      create() {
        paintFans(this)
        paintFloor(this)
        const bg = this.add.image(0,0,'floor').setOrigin(0)
        const stage = this.add.image(0,0,'stage').setOrigin(0)
        const fx = this.add.graphics()
        const fan = (id, frame=0) => this.add.image(0,0,'fan'+id,frame)
        const band = [fan(1,5),fan(2,6),fan(5,5)]
        const singer = fan(10).setDepth(2)
        const mic = this.add.graphics().setDepth(6.5)
        const crowd = this.add.group()
        const marks = this.add.graphics().setDepth(.5)
        const fire = this.add.graphics().setDepth(1.5).setBlendMode(Phaser.BlendModes.ADD)
        const cues = this.add.graphics().setDepth(3)
        const flyer = fan(3,3).setDepth(6.4).setVisible(false)
        const crew = [fan(1),fan(4),fan(2)].map(f => f.setVisible(false))
        const contact = this.add.graphics().setDepth(6.25)
        const captain = fan(6).setDepth(2.2).setVisible(false)
        const glow = this.add.graphics().setDepth(3.5).setBlendMode(Phaser.BlendModes.ADD)
        const guest = fan(7).setDepth(5)
        const support = Array.from({length: 9}, (_,i) => fan(1+i%6,4).setDepth(4))
        const player = fan(0).setDepth(6)
        const tempo = this.add.graphics().setDepth(5.9) // sopra il pubblico, sotto il protagonista
        const fxs = effects(this)
        const marker = this.add.triangle(0,0,0,0,18,0,9,10,lime).setStrokeStyle(2,0x151011).setDepth(7)
        let w,h,top,size,star,left,width,height
        const X = n => left + n*width
        const Y = n => top + size*.37 + n*height

        const layout = () => {
          if (!parent.clientWidth || !parent.clientHeight) return
          w = parent.clientWidth
          h = parent.clientHeight
          // Pixel reali del telefono, fino a 2×: i contorni restano netti.
          const dense = Math.min(2, window.devicePixelRatio || 1)
          this.scale.resize(w*dense,h*dense)
          this.cameras.main.setOrigin(0).setZoom(dense)
          size = Math.min(w*.185,h*.135)
          left = Math.max(size*.6, w*.09)
          top = Phaser.Math.Clamp(w/3,h*.27,h*.36)
          star = Math.min(top*.49,w*.24) // chi suona è più grande del pubblico
          width = w-left*2
          // Il campo finisce sopra il joystick: i piedi e l'anello del battito restano sempre visibili.
          const controls = parent.getBoundingClientRect().bottom-document.querySelector('#stick').getBoundingClientRect().top
          height = h-top-controls-size*1.12
          const bgWidth = Math.max(w,top*2.35)
          stage.setDisplaySize(bgWidth,top).setX((w-bgWidth)/2)
          bg.setPosition(0,top).setDisplaySize(w,h-top)
          marks.clear()
          fillRoom()
        }

        function fillRoom() {
          crowd.clear(true,true)
          const gap = size * .54
          for (let row=0; row*gap < h-top+gap; row++) {
            for(let col=0; col*gap<w+gap; col++) {
              const x = (col + Math.random()*.5)*gap
              const y = top + row*gap + Math.random()*.3*gap
              const u = (x-X(.5))/width, v = (y-Y(.46))/height
              const edge = u*u*3.5+v*v*2.4 > .83
              if ((!edge && Math.random() < .83) || (y<Y(.12) && Math.abs(u)<.27)) continue
              const f = fan(1+Math.floor(Math.random()*6),Math.random()<.35 ? 3 : 0)
              // Ognuno si muove a modo suo, ma tutti seguono lo stesso tempo.
              const kind = ['jump','jump','bang','sway'][Math.floor(Math.random()*4)]
              f.home = {x,y,phase:Math.random()*20,frame:f.frame.name,kind,flip:Math.random()<.5,
                lag:Math.random()<.75 ? Math.random()*2.5 : Infinity}
              // Corporature diverse, più piccoli verso il palco. In fondo restano sagome scure.
              const far = .82+.26*(y-top)/(h-top)
              f.home.tall = size*far*(.68+Math.random()*.2)
              f.home.wide = f.home.tall*(.9+Math.random()*.24)
              f.home.zone = zoneOf((x-X(0))/width,(y-Y(0))/height)
              f.home.dark = y > h-size*.7
              crowd.add(f)
            }
          }
          // I fan più vicini al pit corrono con il giocatore nei rituali.
          const near = f => Math.hypot((f.home.x-X(.5))/width,(f.home.y-Y(.55))/height)
          crowd.getChildren().slice().sort((a,b)=>near(a)-near(b)).slice(0,PACK).forEach((f,i)=>{ f.home.slot=i })
        }
        layout()
        const observer = new ResizeObserver(layout)
        observer.observe(parent)
        this.events.once('shutdown', () => observer.disconnect())
        const pop = (x,y,text,loss=false) => {
          const label = this.add.text(x,y,text,{
            fontFamily:'Anton, sans-serif', fontSize: Math.max(19,Math.min(34,size*.3))+'px', resolution: 2,
            color:loss ? '#ff6745' : '#ddff19',stroke:'#100d15',strokeThickness:5
          }).setOrigin(.5).setDepth(9).setAngle(-7)
          label.x=Phaser.Math.Clamp(x,label.width/2,w-label.width/2)
          // Gli errori restano all'altezza del petto, per non coprire l'anello ai piedi.
          this.tweens.add({targets:label,y:y+(y<top ? .86 : loss ? .25 : -.86)*size,
            alpha:{value:0,ease:'Quad.easeIn'},duration:loss ? 1050 : 800,
            ease:'Quad.easeOut',onComplete:()=>label.destroy()})
        }

        function puddle(r, t) {
          const x=X(r.x), y=Y(r.y)+size*.44, side=r.x>.5 ? -1 : 1
          const rx=width*spill.rx, ry=height*spill.ry
          cues.fillStyle(0xff9d09,r.wait ? .32 : .85).fillEllipse(x,y,2*rx,2*ry)
          cues.lineStyle(3,0xffdc68,.84+.16*wave(14*t)).strokeEllipse(x,y,2*rx,2*ry)
          for (let i=0;i<6;i++) {
            cues.fillStyle(0xffefb5).fillCircle(x+rx*.77*Math.cos(i),y+ry*.75*wave(i+t*.45),2+i%3)
          }
          guest.setTexture('fan7').setFlipX(side>0).setAngle(side*10)
          guest.setPosition(x+side*(rx+size*.28),y-size*.57+4*wave(t*10))
        }

        function charge(r,t) {
          const y=Y(r.y)+size*.44, dir=r.dir, radius=height*.095
          cues.fillStyle(0xff3020,r.wait ? .35 : .18).fillRect(0,y-radius,w,radius*2)
          cues.lineStyle(4,0xffdbac,.85)
          for (let x=0;x<w+42;x+=42) {
            const u=x+dir*((t*72)%42-21)
            cues.beginPath().moveTo(u-dir*8,y-7).lineTo(u,y).lineTo(u-dir*8,y+7).strokePath()
          }
          guest.setTexture('fan8',1+Math.floor(t*12)%2).setFlipX(dir>0).setAngle(dir*19)
          guest.setPosition(Phaser.Math.Clamp(X(r.x),size*.35,w-size*.35),Y(r.y)+4*wave(t*22))
        }

        // Ombra che si stringe dove atterra il surfer: quando i cerchi coincidono è il momento.
        function incoming(p,s,t) {
          const x=X(s.x), y=Y(s.y)+size*.55, left=Math.max(0,s.go-t), rx=width*reach.rx, ry=height*reach.ry
          const mine=under(p,'surfer'), k=1+left*.75
          cues.fillStyle(0x0b0810,.6).fillEllipse(x,y,2*rx*(1-.3*unit(left/2)),2*ry*(1-.3*unit(left/2)))
          cues.lineStyle(4,lime,mine ? 1 : .7).strokeEllipse(x,y,2*rx,2*ry)
          cues.lineStyle(11,0x100d15,.8).strokeEllipse(x,y,2*rx*k,2*ry*k)
          cues.lineStyle(5,0xffffff,1).strokeEllipse(x,y,2*rx*k,2*ry*k)
          const far=unit(left/2.4)
          flyer.setVisible(true).setTexture('fan3',3).setDisplaySize(size,size)
            .setPosition(x-s.dir*far*w*.8,y-size*(.75+1.5*wave(far*Math.PI*.6)))
            .setFlipX(s.dir<0).setAngle(s.dir*(84+wave(t*9)*8))
        }

        // Fan a terra: cerchio che si consuma e tacche per i tocchi già dati.
        function grounded(p,s,t) {
          const x=X(s.x), y=Y(s.y)+size*.5, rx=width*reach.rx, ry=height*reach.ry, mine=under(p,'fallen')
          cues.fillStyle(lime,mine ? .24 : .1).fillEllipse(x,y,2*rx,2*ry)
          cues.lineStyle(4,lime,mine ? 1 : .55+.35*wave(t*9)).strokeEllipse(x,y,2*rx,2*ry)
          for (let i=0;i<HELP;i++) contact.fillStyle(i<s.help ? lime : 0x100d15).fillCircle(x+(i-.5)*size*.3,y-size*.72,size*.1)
            .lineStyle(3,0xffefd7).strokeCircle(x+(i-.5)*size*.3,y-size*.72,size*.1)
          flyer.setVisible(true).setTexture('fan3',8).setDisplaySize(size*.9,size*.9).setFlipX(false)
            .setPosition(x,y-size*(.12+.14*s.help)).setAngle(-86+38*s.help+wave(t*7)*4)
        }

        function threats(p,t) {
          const r=p.risk, s=p.surprise
          cues.clear()
          contact.clear()
          flyer.setVisible(false)
          if (s?.kind==='surfer') incoming(p,s,t)
          if (s?.kind==='fallen') grounded(p,s,t)
          guest.setVisible(!!r && ['beer','mosher','security'].includes(r.kind))
          if (!guest.visible) return
          if (r.kind==='beer') puddle(r,t)
          if (r.kind==='mosher') charge(r,t)
          if (r.kind==='security') {
            const dir=p.x>.5 ? -1 : 1
            guest.setTexture('fan9',1+Math.floor(t*7)%2).setFlipX(dir>0).setAngle(-dir*4)
            guest.setPosition(X(p.x)+dir*(size*.57+r.wait*width*.1),top-size*.46)
          }
          guest.setDisplaySize(size,size)
        }

        function rituals(p,t) {
          const e=p.event
          if (p.ring) prompts(p,p.ring)
          if (e?.id==='circle') track(e,t)
          if (e?.id==='rowing') sea(e,t,p)
          captain.setVisible(e?.id==='rowing')
          if (captain.visible) steer(e,t)
          if (active(e,'wall') && p.mode!=='charge') sides(p,t)
          glow.clear()
          if (e?.id==='lighters') {
            const dark=unit(Math.min(t-e.from,e.to-t)/1.5)
            fx.fillStyle(0x07040c,.5*dark).fillRect(0,top,w,h-top)
            for(const f of crowd.getChildren()) if (f.frame.name===LIGHTER) flame(f,f.home.tall,t)
            if (player.frame.name===LIGHTER) flame(player,size*BIG*HERO,t)
          }
        }

        // Pista consumata dalla corsa, con scie che girano insieme al gruppo.
        let base=Math.PI/2, puff=0
        function track(e,t) {
          const n=beatIn(e,gig.beats,t), k=fade(e,t), foot=size*.42
          fx.lineStyle(size*.75,0x0b0810,.4*k).strokeEllipse(X(oval.x),Y(oval.y)+foot,width*oval.rx*2,height*oval.ry*2)
          for (let i=0;i<9;i++) {
            const a=base+lap(e,n)*1.15+i*.7, far=[.8,1.2,1][i%3]
            fx.lineStyle(3,0xffd9a8,.38*k).beginPath()
            for (let s=0;s<=5;s++) {
              const q=spot(a+s*.06), x=X(.5+(q.x-.5)*far), y=Y(oval.y+(q.y-oval.y)*far)+foot
              s ? fx.lineTo(x,y) : fx.moveTo(x,y)
            }
            fx.strokePath()
          }
          if (t<puff && puff-t<1) return
          puff=t+.07
          const f=crowd.getChildren()[Math.floor(Math.random()*crowd.getLength())]
          if (k>.8 && f.home.slot!==undefined) {
            fxs.dust(f.x,f.y+f.home.tall*.45)
            stain(f.x,f.y+f.home.tall*.45)
          }
        }

        // Mare, schiuma che scorre e scafo con la prua verso il palco.
        let foam=0, dip=0
        function sea(e,t,p) {
          const n=beatIn(e,gig.beats,t), k=fade(e,t), tilt=list(e,n), power=n>11 && n<15.4 ? 1.9 : 1
          fx.fillStyle(0x0c4a58,.72*k).fillRect(0,top,w,h-top)
          foam+=power*Math.max(.25,heave(n))*size*.05
          for (let i=0;i<13;i++) {
            const y=top+((i*size*.62+foam)%(h-top)), shift=size*(i%2)*.7
            fx.lineStyle(3,0x9be3e0,.34*k).beginPath()
            for (let s=0;s<=22;s++) {
              const x=w*s/22, v=y+wave(x/size*2.4+shift+t*2)*size*.08
              s ? fx.lineTo(x,v) : fx.moveTo(x,v)
            }
            fx.strokePath()
          }
          const turn=tilt*.09, sway=tilt*width*.05, cx=X(seat.x)+sway, cy=Y(.5)+size*.3
          const hull=[[0,-.5],[.2,-.37],[.36,-.2],[.4,.05],[.38,.32],[.25,.47],[-.25,.47],[-.38,.32],[-.4,.05],[-.36,-.2],[-.2,-.37]]
            .map(([a,b]) => ({x:cx+a*width-b*height*turn,y:cy+b*height+a*width*turn*1.6}))
          fx.fillStyle(0x4a2417,k).fillPoints(hull,true,true)
          fx.lineStyle(size*.2,0x100d15,k).strokePoints(hull,true,true)
          fx.lineStyle(size*.11,0xb5673a,k).strokePoints(hull,true,true)
          for (const b of [-.25,-.12,.01,.14,.27,.4]) fx.lineStyle(3,0x2a130d,.8*k)
            .lineBetween(cx-.32*width-b*height*turn,cy+b*height-.32*width*turn,cx+.32*width-b*height*turn,cy+b*height+.32*width*turn)
          // Schizzi lungo le fiancate a ogni tirata, alti sul lato che scende con l'onda.
          const beat=n>=11 ? Math.floor(n-10.9) : Math.floor((n-2.9)/2)-9
          if (beat!==dip && n>2.9 && n<15.4) {
            dip=beat
            for (const side of [-1,1]) for (const b of [.05,.35]) fxs.spray(cx+side*.41*width,cy+b*height,5)
          }
          if (Math.abs(tilt)>.75 && Math.random()<.5) fxs.spray(cx+Math.sign(tilt)*.4*width,cy+(Math.random()-.3)*height*.6,4)
          if (p.leap===t) for (let i=0;i<6;i++) fxs.spray(w*(i+.5)/6,cy+height*.3,9)
        }

        // Il capitano a prua dà il tempo con le braccia.
        function steer(e,t) {
          const n=beatIn(e,gig.beats,t), k=fade(e,t), tilt=list(e,n), up=heave(n)<0 || n>15
          captain.setFrame(up ? 3 : BORED).setDisplaySize(size*.98,size*.98).setAlpha(k)
            .setPosition(X(.5+tilt*.09),Y(.085)-Math.max(0,-heave(n))*size*.14).setAngle(tilt*17)
        }

        function arrow(x,y,[dx,dy],s,color,alpha) {
          const at=(u,v) => ({x:x+(dx*u-dy*v)*s,y:y+(dy*u+dx*v)*s})
          const shape=[at(.6,0),at(0,-.58),at(0,-.24),at(-.55,-.24),at(-.55,.24),at(0,.24),at(0,.58)]
          contact.fillStyle(color,alpha).fillPoints(shape,true,true)
          contact.lineStyle(4,0x100d15,alpha).strokePoints(shape,true,true)
        }

        // Cosa fare negli eventi di gruppo: arco del passo durante la corsa, freccia e anello che si chiude per le spinte.
        function prompts(p,r) {
          const x=X(p.x), y=Y(p.y), row=p.mode==='rowing', pad=size*.5
          const spots=row ? strokeBeats : shoveBeats(p.event), ways=row ? strokes(p.event) : p.event.moves
          if (r.down) return
          if (r.phase==='run' || r.phase==='sprint') {
            const from=-Math.PI/2, end=from+TURN*Math.max(.02,r.pace)*(r.way ?? 1)
            contact.lineStyle(10,0x100d15,.7).strokeCircle(x,y,size*.82)
            contact.lineStyle(6,r.pace>.6 ? lime : r.pace>.3 ? 0xffb02e : red,1)
              .beginPath().arc(x,y,size*.82,from,end,r.way<0).strokePath()
            // Nella remata veloce due frecce si alternano al ritmo giusto.
            if (row) for (const v of [-1,1]) arrow(x,y+v*size*1.2,[0,v],size*.6,lime,heave(r.n)*v>0 ? 1 : .25)
          }
          for (const i of [r.next+1,r.next]) {
            const left=spots[i]-r.n, dir=arrows[ways[i]]
            if (!(left<(i===r.next ? 1.7 : row ? 1.2 : 1.4) && left>-.5)) continue
            const ax=Phaser.Math.Clamp(x+dir[0]*size*1.2,pad,w-pad), ay=Math.max(top+pad*.6,y+dir[1]*size*1.2)
            if (i>r.next) { arrow(ax,ay,dir,size*.42,0xffefd7,.55); continue }
            arrow(ax,ay,dir,size*.72,lime,1)
            contact.lineStyle(5,0xffefd7,1).strokeCircle(ax,ay,size*(.5+.42*Math.max(0,left)))
          }
          if (r.phase==='bump') contact.lineStyle(6,lime,1).strokeCircle(x,y,size*(.62+Math.max(0,16-r.n)*.9))
        }

        // Le due zone da cui caricare. Quella scelta si accende.
        function sides(p,t) {
          for (const dir of [-1,1]) {
            const mine=(p.x-.5)*dir>SIDE, edge=X(.5+dir*SIDE), x=dir<0 ? 0 : edge, span=dir<0 ? edge : w-edge
            cues.fillStyle(lime,mine ? .15+.05*wave(t*8) : .06).fillRect(x,top,span,h-top)
            cues.lineStyle(4,lime,mine ? 1 : .5).lineBetween(edge,top,edge,h)
            for (let i=0;i<5;i++) {
              const y=top+(h-top)*(i+.5)/5, tip=X(.5+dir*.1)+dir*6*wave(t*6)
              cues.lineStyle(5,lime,mine ? .8 : .25).beginPath()
                .moveTo(tip+dir*14,y-14).lineTo(tip,y).lineTo(tip+dir*14,y+14).strokePath()
            }
          }
        }

        // Fiamma a goccia sulla punta dell'accendino: oscilla e si piega contro il movimento.
        function flame(f,s,t) {
          const a=Phaser.Math.DegToRad(f.angle), k=f.flipX ? -1 : 1
          const dx=k*lighterTip.x*s, dy=lighterTip.y*s
          const x=f.x+dx*Math.cos(a)-dy*Math.sin(a), y=f.y+dx*Math.sin(a)+dy*Math.cos(a)
          const n=f.home?.phase ?? 0, flick=1+.16*wave(t*23+n)+.08*wave(t*41+n*3)
          const r=s*.045, lean=-f.angle*s*.006
          glow.fillStyle(0xff7a12,.13).fillCircle(x,y-r*2,s*.24*flick)
          for (const [color,q] of [[0xff9a1f,1],[0xfff1b8,.5]]) {
            glow.fillStyle(color,.95).fillCircle(x,y-r*q,r*q)
              .fillTriangle(x-r*q,y-r*q,x+r*q,y-r*q,x+lean*q,y-r*q-r*3.2*q*flick)
          }
        }

        function slip(r,a,t) {
          const x=X(r.x), y=Y(r.y), fall=unit(Math.min(a/.46,(1-a)/.34))
          const dir=r.x<.5 ? 1 : -1
          puddle(r,t)
          guest.setVisible(true).setAngle(dir*(12+12*fall))
          player.setFrame(8).setAngle(103*dir*fall)
          player.setPosition(x+dir*fall*size*.17,y+size*(.17*fall-.22*wave(fall*Math.PI)))
          const k=unit((a-.26)/.69)
          const splash=4*k*(1-k)
          for(let i=0;i<12;i++){
            const dx=(i%2 ? 1 : -1)*size*(.22+k*(.48+i*.043))
            const height=splash*size*(.42+.2*(i%4))
            const base=y+size*.38
            contact.fillStyle(i%3 ? 0xffb414 : 0xfff0cc,splash)
              .fillTriangle(x+dx*.23,base,x+dx*.54,base,x+dx*.75,base-height*.54)
              .fillEllipse(x+dx,base-height,size*.08,size*(.06+i%3*.05))
          }
        }

        function recoil(r,a) {
          const x=X(r.x), y=Y(r.y), hop=wave(a*Math.PI)
          guest.setTexture('fan8',1).setFlipX(r.dir>0).setAngle(r.dir*20).setVisible(true)
          guest.setPosition(x+r.dir*size*(a*.65-.48),y)
          player.setFrame(8).setAngle(47*r.dir*hop)
          player.setPosition(x+(player.x-x)*a*(2-a),y-size*.37*hop)
          contact.lineStyle(4,0xffea9e,1-a)
          for(let i=0;i<8;i++){
            const dx=size*Math.cos(i*.785), dy=size*wave(i*.785)
            contact.lineBetween(x+dx*.13,y+dy*.13,x+dx*(.38+a*.38),y+dy*(.38+a*.38))
          }
        }

        function eject(r,a) {
          const dir=r.x>.5 ? -1 : 1, x=X(r.x), y=top-size*.42
          const lift=unit(a/.33), flight=unit((a-.33)/.6)
          const arm=x+dir*size*.55
          guest.setTexture('fan9',a<.4 ? 3 : 0).setPosition(arm,y)
            .setFlipX(dir>0).setAngle(dir*(lift-flight)*16).setVisible(true)
          player.setFrame(8).setAngle(-dir*(lift*32+flight*328))
          player.setPosition(x+dir*size*.15*wave(lift*Math.PI),
            y+(player.y-y)*flight*flight-size*(.48*lift*(1-flight)+.34*wave(flight*Math.PI)))
          if (a<.35) {
            contact.lineStyle(size*.115,0x100d15).lineBetween(arm,y+size*.1,x,player.y+size*.13)
            contact.fillStyle(0xbc704c).fillCircle(x,player.y+size*.13,size*.08)
          }
        }

        // Travolto dal muro: a terra, con le stelle che girano.
        function trample(r,a,t) {
          const fall=unit(Math.min(a/.2,(1-a)/.25))
          guest.setVisible(false)
          player.setFrame(8).setAngle(-(r.dir ?? 1)*95*fall)
          player.setPosition(X(r.x),Y(r.y)+size*(.3*fall-.3*wave(fall*Math.PI)))
          contact.fillStyle(0xffea9e)
          for (let i=0;i<5;i++) {
            const n=t*5+i*TURN/5
            contact.fillCircle(player.x+size*.5*Math.cos(n),player.y-size*.45+size*.14*wave(n),size*.05*fall)
          }
        }

        function react(r,t) {
          const a=unit((t-r.start)/r.duration)
          if (r.kind==='beer') slip(r,a,t)
          if (r.kind==='mosher') recoil(r,a)
          if (r.kind==='security') eject(r,a)
          if (r.kind==='wall' || r.kind==='surfer') trample(r,a,t)
          guest.setDisplaySize(size,size)
          marker.setPosition(player.x,player.y-size*.62)
        }

        // Wall of death: 1 folla aperta ai lati, -1 folla richiusa al centro dopo il via.
        const fade = (e,t) => unit(Math.min(t-e.from,(e.to-t)*2))
        const split = (e,t) => e?.id!=='wall' ? 0 : fade(e,t)*(1-2*unit((t-e.go)/.4)**2)

        // Un corridore del cerchio. A turno chi sta dietro a un branco spinge e chi è davanti sbanda.
        function racer(e,t,slot,ring) {
          const m=herd[slot], n=beatIn(e,gig.beats,t), way=ring?.way ?? (e.twist && n>=8.5 ? -1 : 1), b=Math.floor(n)
          const shove=(b+m.cluster*2)%3===0 ? wave((n-b)*Math.PI) : 0
          const rear=m.rank===(way>0 ? 0 : m.last), side=m.rank%2 ? 1 : -1
          // Sul battito delle frecce i vicini si buttano addosso al giocatore.
          const near=(m.a+Math.PI)%TURN-Math.PI, close=Math.abs(near)<.75
          const hit=close ? Math.max(0,...shoveBeats(e).map(s => 1-Math.abs(n-s)/.45)) : 0
          const a=base+lap(e,n)+m.a+way*shove*(rear ? .07 : .13)-Math.sign(near)*hit*.16
          const q=spot(a), r=m.lane+(rear ? 0 : side*.12*shove), dx=-wave(a)*way
          const stride=Math.floor(Math.abs(lap(e,n))*7+slot*1.7)%4
          return {x:.5+(q.x-.5)*r, y:oval.y+(q.y-oval.y)*r, flip:hit ? near*wave(a)<0 : dx<0, grow:1+.16*(q.y-oval.y)/oval.ry,
            hop:Math.abs(wave(Math.abs(lap(e,n))*11+slot))*.07, frame:hit>.2 || (rear && shove>.25) ? PUSH : RUN+stride,
            angle:dx*13-Math.cos(a)*9+(rear ? 0 : side*17*shove)}
        }

        // Un rematore: la tirata parte dalla prua e arriva a poppa, sulle onde tutti si piegano insieme.
        function rower(e,t,slot) {
          const {u,r,x,y}=benches[slot], n=beatIn(e,gig.beats,t), late=r*.05, L=heave(n-late), tilt=list(e,n-late)
          return {x:x+tilt*.05-(y-.5)*tilt*.1, y:y+L*.022+(x-.5)*tilt*.22, flip:u>0, grow:.8+r*.02, hop:0,
            frame:oar(L,heave(n-late-.08)), angle:tilt*17+wave(n*Math.PI+slot)*2, bend:1-L*.06}
        }
        const oar = (L,before) => ROW+(L<-.45 ? 0 : L>.45 ? 2 : L>before ? 1 : 3)

        // Posizione nel pit durante gli eventi: cerchio, nave o due muri che si scontrano.
        function runner(e,t,{slot,x},ring) {
          if (slot===undefined) return
          if (e?.id==='circle') return racer(e,t,slot,ring)
          if (e?.id==='rowing') return rower(e,t,slot)
          if (e?.id==='wall') {
            const side=Math.sign(x-X(.5)) || 1
            return {x:.5+side*(.05+.33*Math.max(0,split(e,t))+.02*wave(t*7+slot)), y:.12+.78*(slot*5%PACK)/PACK}
          }
        }

        // Chi è vicino all'impatto vola via e atterra girando.
        function fling(f,slot,a) {
          const way=slot*2.4, far=size*(1.1+slot%4*.35)*a*(2-a)
          f.setPosition(f.x+Math.cos(way)*far, f.y+wave(way)*far*.6-size*(.9+slot%3*.3)*wave(a*Math.PI))
          f.setFrame(8).setDepth(5.5)
          f.angle=360*a*(slot%2 ? 1 : -1)
        }

        function audience(t, x, y, pulse, jumping, p, step) {
          const e = p.event
          const blast = t-(p.slam ?? -9)
          const gap = split(e,t)*size*.8, lit = e?.id==='lighters', rim = e?.id==='circle' ? fade(e,t) : 0
          if (p.mode==='circle') base=p.ring.base
          const waves = e?.id==='rowing' ? fade(e,t) : 0, leap=unit((t-(p.leap ?? -9))/.55)
          aisle += ((p.gate && p.mode!=='surf' ? 1 : 0)-aisle)*.08
          for(const f of crowd.getChildren()) {
            const {x:ox,y:oy,phase,frame,kind,lag,flip,slot,tall,wide,zone,dark} = f.home
            // Freddi a braccia conserte, tiepidi ondeggiano, accesi saltano con le mani alzate.
            // Attorno al Circle pit chi guarda alza le braccia e si sporge verso la pista.
            const heat=p.zones[zone], hot=heat>=LIT || (Math.max(rim,waves)>.3 && !dark), bored=heat<.18 && !slot && rim<.3 && waves<.3 && phase%1<.8
            const power=pulse*(bored ? .1 : .55+heat), s=tall
            const dx=ox-x, dy=oy-y, dist=Math.max(1,Math.hypot(dx,dy))
            const push=Math.max(0,size*(.67+jumping*.45)-dist)
            const beat=step*TURN+phase%1*.6, raised=lit && t-e.from>lag
            // Salto a mezza sinusoide con pausa a terra, schiacciato all'atterraggio.
            const jumper=kind==='jump' || hot
            const hop=raised || bored || !jumper ? 0 : Math.max(0,wave(beat))
            const land=jumper && !raised && !bored ? Math.max(0,-wave(beat))**4 : 0
            const swing=raised ? 9*wave(t*1.7+ox/w*2) : bored ? 1.5*wave(t+phase) : kind==='bang' && !hot ? wave(beat*2)*(pulse/size)*50 : 5*wave(t*2+phase)
            f.setFrame(raised ? LIGHTER : bored && !lit ? BORED : hot ? 3 : frame)
              .setTint(dark ? shadow : lit ? 0x6d4650 : heatTint(heat)).setDisplaySize(wide*(1+land*.08),s*(1+hop*.06-land*.1))
            f.setPosition(ox+wave(t*1.3+phase)*size*.06+push*dx/dist+Math.sign(ox-X(.5))*gap,
              oy-hop*power+land*s*.05+push*dy/dist)
            f.angle = swing + dx/dist*push*.28
            // Palco aperto: chi sta davanti si sposta e lascia passare.
            if (aisle>.02 && Math.abs(ox-X(.5))<width*.3 && oy<Y(.4)) f.x+=(Math.sign(ox-X(.5)) || 1)*size*.7*aisle
            // Il pubblico attorno alla nave fa il mare.
            if (waves && slot===undefined) {
              f.y+=wave(ox/size*1.1+oy/size*.5-t*4.2)*size*.17*waves
              f.angle=wave(ox/size-t*4.2)*9
              if (waves>.5) f.setTint(dark ? 0x173c48 : 0x5fa9ae)
            }
            if (rim && slot===undefined) f.setPosition(f.x+(X(.5)-f.x)*.07*rim*Math.max(0,wave(beat)),f.y+(Y(.5)-f.y)*.05*rim*Math.max(0,wave(beat)))
            const run=runner(e,t,f.home,p.ring), k=run ? fade(e,t) : 0
            if (k) {
              f.setPosition(f.x+(X(run.x)-f.x)*k,f.y+(Y(run.y)-f.y)*k)
              if (run.frame) {
                const tall=s+(size*.98*run.grow-s)*k
                f.setDisplaySize(tall,tall*(run.bend ?? 1)).setTint(k>.5 ? 0xe2b8a4 : heatTint(heat)).y-=run.hop*size
                fx.fillStyle(0x0b0810,.5*k).fillEllipse(f.x,Y(run.y)+size*.44,size*.62,size*.18)
              }
              if (k>.3) f.setFrame(run.frame ?? 1+Math.floor(t*11+slot)%2)
              if (leap<1 && waves) f.setFrame(3).y-=wave(leap*Math.PI)*size*(.55+slot%3*.12)
            }
            const dir=f.x-(f.home.last ?? f.x)
            f.home.last=f.x
            f.setFlipX(k>.3 && run.frame ? run.flip : k && Math.abs(dir)>.3 ? dir<0 : flip).setDepth(1+f.y/h)
            if (k) f.angle=(run.angle ?? Math.sign(dir)*8)*k
            if (slot!==undefined && blast<.85) fling(f,slot,blast/.85)
          }
          band.forEach((f,i)=>{
            const s = star
            f.setDisplaySize(s,s).setFlipX(i===2)
            // La band salta quando il giocatore centra un Perfetto o un evento.
            const joy=unit(1-(t-cheer)/.5)
            f.setPosition(w*[.14,.39,.87][i],top*.65-Math.abs(wave(step*Math.PI+i*.3))*s*(.05+.1*joy))
            f.angle = wave(step*TURN+i) * (i===1 ? 4 : 11+7*joy)
          })
        }

        function singerX(p) {
          const home=X(.71)
          if (p.mode!=='stage' && p.reaction?.kind!=='security') return home
          const beside=Math.min(w-star*.4,X(p.x)+(size+star)*.38)
          return home+(beside-home)*unit((p.x-.5)/(micEdge-.5))
        }

        function vocals(p,t) {
          const offer=micLive(p), x=singerX(p)
          const shout=p.mode==='stage' && t-p.micAt<.38
          const y = top-star*.49+wave(t*13)*star*.045
          singer.setPosition(x,y).setDisplaySize(star,star).setFrame(1+Math.floor(t*5)%2)
          singer.setAngle(shout ? -21 : (offer ? -10 : 0)+wave(t*9)*7)
          const mx = shout ? (player.x+x)/2 : x-star*(offer ? .39 : .18)
          if (shout) player.setFrame(7).setAngle(18+wave(t*32)*4)
          mic.setDepth(shout ? 6.5 : 2.5)
          microphone(mx,y-star*.035,x,t,offer || shout)
        }

        function microphone(mx,my,x,t,lit) {
          const ink=0x100d15
          mic.clear()
          mic.lineStyle(3,ink).beginPath().moveTo(mx,my).lineTo(mx+star*.22,my+star*.4)
            .lineTo(x+star*.48,top).strokePath()
          mic.lineStyle(star*.1,ink).lineBetween(mx,my,mx+star*.15,my+star*.25)
          mic.fillStyle(0xfa9964).fillCircle(mx+star*.1,my+star*.17,star*.07)
          mic.fillStyle(ink).fillCircle(mx,my,star*.13)
          mic.fillStyle(lit ? lime : 0xffefd7).fillCircle(mx,my,star*.09)
          mic.lineStyle(1.5,ink).lineBetween(mx-star*.07,my+2,mx+star*.07,my-2)
            .lineBetween(mx-2,my-star*.07,mx+2,my+star*.07)
          if (lit) {
            mic.lineStyle(3,lime)
            for(let i=-1;i<=1;i++) mic.lineBetween(mx+i*star*.14,my-star*.18,
              mx+i*star*.25,my-star*(.3+.04*wave(20*t)))
          }
        }

        function guide(p,t) {
          const riding = p.mode === 'surf' || p.mode === 'dive'
          support.forEach((f,i)=>{
            const n = .14+i*.105, x=X(hands(n)), y=Y(n)
            f.setVisible(riding && n>p.y-.14)
            if(!f.visible) return
            f.setDisplaySize(size*.92,size*.92).setPosition(x,y+size*.22+wave(t*12+i)*3)
            fx.fillStyle(lime,.2).fillEllipse(x,y,width*.33,size*.56)
          })
          if (p.mode === 'pit') {
            const call=stageFree(p), s=call ? 2 : 1
            if (call && p.y>.2 && !p.ring) carpet(p,t)
            fx.fillStyle(lime,call ? 1 : .5)
            for (let i=-1;i<=1;i++) {
              const x=X(.5+i*(call ? .14 : .08)), y=top+5+wave(t*5)*3*s
              fx.fillTriangle(x-7*s,y+6*s,x,y,x+7*s,y+6*s)
            }
          }
        }

        // Frecce sul pavimento dal giocatore al palco aperto.
        function carpet(p,t) {
          const x0=X(p.x), y0=Y(p.y)+size*.1, x1=X(.5), y1=top+size*.25, long=Math.hypot(x1-x0,y1-y0), count=Math.floor(long/(size*.4))
          for (let i=0;i<count;i++) {
            const q=(i+(t*1.6)%1)/count, x=x0+(x1-x0)*q, y=y0+(y1-y0)*q, s=size*.17
            fx.lineStyle(size*.08,lime,.85*Math.min(1,q*4,(1-q)*4)).beginPath().moveTo(x-s,y+s*.7).lineTo(x,y).lineTo(x+s,y+s*.7).strokePath()
          }
        }

        function pose(p,t) {
          const age = t-p.last, air = t-p.jump, stageMode = p.mode==='stage'
          const surf = p.mode==='surf', dive = p.mode==='dive'
          const jumping = p.mode==='pit' && air<.36 ? Math.sin(air/.36*Math.PI) : 0
          let x=X(p.x), y=stageMode ? top-size*.42 : Y(p.y)
          if (dive) {
            const a=age/.55
            x += (X(hands(.14))-x)*a
            y=top + (Y(.14)-top)*a-size*(.45+wave(a*Math.PI))
          }
          return { x, y, age, air, dive, surf, jumping }
        }

        function lights(t,mood,beat) {
          fx.clear()
          // Le luci battono a tempo, sempre più forti con la Carica.
          const flash=(1-beat.at+Math.floor(beat.at))**3
          if (mood) fx.fillStyle(mood>1 ? 0xff5a02 : 0xff1802,.05*mood+.08*mood*flash).fillRect(0,top,w,h-top)
          for (const dir of [-1,1]) for (let i=0;i<=mood;i++) {
            const aim = w*(.5+dir*(.22-.16*i)*wave(t*1.8+i))
            fx.fillStyle([0xff9d64,0xffc05a,0xfff0a8][mood],.07+.05*mood*flash)
            fx.fillTriangle(w*(.5+dir*(.40-.14*i)),top*.14,aim-size,h,aim+size,h)
          }
          stage.setTint([0x9a7a80,0xe0c4c0,0xffffff][mood])
          flames(t,mood,flash)
        }

        // Fiamme sul palco a ogni battito, solo con il locale in fiamme.
        function flames(t,mood,flash) {
          fire.clear()
          if (mood<2) return
          for (const n of [.03,.27,.55,.97]) for (const [color,k] of [[0xff5a12,1],[0xffc23a,.55]]) {
            const x=w*n, tall=top*(.34+.46*flash)*k, half=size*.24*k, lean=half*wave(t*17+n*9)
            fire.fillStyle(color,.75).fillTriangle(x-half,top*.98,x+half,top*.98,x+lean,top*.98-tall)
          }
        }

        // Luce sul pavimento delle zone accese e bordo di quella in cui ti trovi.
        function floorHeat(p) {
          p.zones.forEach((heat,i) => {
            if (heat<.05) return
            const {x,y}=centre(i)
            for (const k of [1,.7,.4]) fx.fillStyle(0xff8a2a,.075*heat).fillEllipse(X(x),Y(y)+size*.4,width*.62*k,height*.42*k)
          })
        }

        // La crew segue i passi del giocatore, un po' in ritardo.
        const trail=[]
        function followers(p,pos,walking,t,step) {
          if (['pit','recover','circle'].includes(p.mode)) trail.unshift({x:pos.x,y:pos.y})
          trail.length=Math.min(trail.length,64)
          crew.forEach((f,i) => {
            f.setVisible(i<p.crew && trail.length>0 && p.mode!=='rowing')
            if (!f.visible) return
            const spot=trail[Math.min(trail.length-1,14*(i+1))], side=[-1,1,-1][i]
            const x=spot.x+side*size*.62, y=spot.y+size*(.16+.1*i), hop=Math.max(0,wave(step*TURN))
            f.setDisplaySize(size*.86,size*.86).setPosition(Phaser.Math.Clamp(x,size*.4,w-size*.4),y-hop*size*.16)
              .setFrame(p.mode==='circle' ? RUN+Math.floor(t*13+i*1.4)%4 : walking ? 1+Math.floor(t*10+i)%2 : 0).setFlipX(side<0).setDepth(5.6+i*.01)
            fx.fillStyle(0x0b0810,.6).fillEllipse(f.x,y+size*.4,size*.6,size*.18)
            fx.lineStyle(2,lime,.7).strokeEllipse(f.x,y+size*.4,size*.6,size*.18)
          })
        }

        // Il concerto lascia segni: impronte e schizzi dove si poga.
        let stains=0
        function stain(x,y) {
          if (stains++>140) return
          const n=Math.random
          marks.fillStyle(stains%5 ? 0x160c12 : 0xb0672f,.2+.14*n())
            .fillEllipse(x+(n()-.5)*size,y+(n()-.5)*size*.35,size*(.12+.2*n()),size*(.05+.07*n()))
        }

        // Anello del battito: quando tocca il cerchio ai piedi è il momento di premere.
        function rhythm(p,{x,y},beat) {
          tempo.clear()
          if (p.ring) return
          const label=action(p)
          if (!['Poga','Rialza','Rilancia','Spallata'].includes(label) && !(label==='Carica' && p.hold!==undefined)) return
          const past=beat.at-Math.floor(beat.at), near=1-past, foot=y+size*.55, k=1+near*1.5
          const hit=unit(1-past/.2), thick=4+4*past
          const band=(q,line,color,alpha) => tempo.lineStyle(line,color,alpha).strokeEllipse(x,foot,size*1.1*q,size*.34*q)
          // Bordo scuro sotto ogni linea: l'anello si stacca da qualunque personaggio.
          band(1,11,0x100d15,.9)
          band(1,5,lime,1)
          band(k,thick+6,0x100d15,.6+.3*past)
          band(k,thick,past>.8 ? lime : 0xffffff,.85+.15*past)
          // Lampo sul battito.
          if (hit) tempo.fillStyle(lime,.45*hit).fillEllipse(x,foot,size*1.1,size*.34)
        }

        function ground({x,y,air,surf,dive,jumping}) {
          if (!surf && !dive) {
            const k=1-jumping*.35, foot=y+size*.55 // l'ombra si stringe mentre sei in aria
            fx.fillStyle(0x0b0810,.7*k).fillEllipse(x,foot,size*1.06*k,size*.3*k)
            fx.lineStyle(4,lime,1).strokeEllipse(x,foot,size*1.1,size*.32)
            if (jumping) fx.lineStyle(4,lime,1-air/.36).strokeEllipse(x,foot,size*(1.1+air*4),size*(.4+air*2))
          }
        }

        // Il protagonista nel cerchio: corre inclinato, si oppone alle spinte, cade e viene rialzato da due fan.
        let brace={at:-9,dir:[0,0]}
        function runs({x,y},p,t) {
          const r=p.ring, big=size*BIG, a=Math.atan2((p.y-oval.y)/oval.ry,(p.x-oval.x)/oval.rx)
          const dx=-wave(a)*r.way, k=unit(1-(t-brace.at)/.35), stride=Math.abs(lap(p.event,r.n)*7)
          facing=k ? Math.sign(brace.dir[0]) || facing : dx<0 ? -1 : 1
          player.setDisplaySize(big,big).setFlipX(facing<0)
          if (r.down) {
            const u=unit(1-(r.down-r.n)/1.6), up=unit((u-.45)/.5), lying=unit(u*6)*(1-up)
            player.setFrame(8).setPosition(x,y+size*.32*lying).setAngle(facing*-92*lying)
            for (const [f,side,id] of [[guest,-1,4],[flyer,1,2]]) {
              f.setVisible(true).setTexture('fan'+id,PUSH).setFlipX(side>0).setDisplaySize(size,size)
                .setAngle(side*-16*(1-up)).setPosition(x+side*size*(.72+1.4*(1-unit(u*3))),y)
            }
          } else {
            player.setFrame(k>.2 || (r.phase==='shove' && r.n%1>.75) ? PUSH : RUN+Math.floor(stride)%4)
              .setPosition(x+brace.dir[0]*size*.28*k,y+brace.dir[1]*size*.28*k-Math.abs(wave(stride*1.57))*size*.07)
              .setAngle(dx*15*(.4+r.pace*.6)-Math.cos(a)*8)
          }
          marker.setPosition(x,player.y-size*.8+wave(t*5)*3)
        }

        // Il protagonista sulla nave segue l'analogico: se sbaglia il tempo si vede. In mare lo ripescano in due.
        let lean=0
        function rows({x,y},p,t) {
          const r=p.ring, big=size*BIG, tilt=list(p.event,r.n)
          lean+=((r.phase==='sit' || r.down ? 0 : r.side ?? 0)-lean)*.3
          if (r.down) {
            const u=unit(1-(r.down-r.n)/1.6), away=unit(u*5)*(1-unit((u-.55)/.4)), sea=x+width*.4*away
            player.setFrame(8).setFlipX(false).setDisplaySize(big,big).setAngle(70*away)
              .setPosition(sea,y+size*.2*away-wave(away*Math.PI)*size*.4)
            if (Math.random()<.4*away) fxs.spray(sea,y+size*.5,5)
            for (const [f,v,id] of [[guest,-1,4],[flyer,1,2]]) f.setVisible(away>.1).setTexture('fan'+id,PUSH).setFlipX(false)
              .setDisplaySize(size*.95,size*.95).setAngle(12).setPosition(sea-size*.95,y+v*size*.38)
          } else {
            player.setFrame(r.n<.8 ? 0 : oar(lean,0)).setFlipX(false).setDisplaySize(big,big*(1-lean*.06)).setAngle(tilt*17)
              .setPosition(x+tilt*width*.05,y+lean*size*.13)
          }
          marker.setPosition(player.x,player.y-size*.8+wave(t*5)*3)
        }

        let facing=1, lastX=0
        function hero({x,y,age,air,surf,dive,jumping}, p,walking,t,lit) {
          if (p.mode==='circle') return runs({x,y},p,t)
          if (p.mode==='rowing') return rows({x,y},p,t)
          if (Math.abs(x-lastX)>.5) facing=Math.sign(x-lastX)
          lastX=x
          const big=size*BIG, holding=p.hold!==undefined, rush=p.mode==='charge'
          if (surf) y -= size*.31
          if (holding) facing=p.x<.5 ? 1 : -1
          const step=t*11, moving=(walking && !jumping && !surf && !dive && !holding) || rush
          const bob=moving ? Math.abs(wave(step))*size*.06 : 0
          // Stretch in salita, squash all'atterraggio, respiro da fermo.
          const land=air>=.36 && air<.5 && !surf && !dive ? wave((air-.36)/.14*Math.PI) : 0
          const sy=1+jumping*.1-land*.16-(holding ? .1 : 0)+(moving || jumping ? 0 : .02*wave(t*3))
          const frame = surf || dive || jumping ? 3 : moving || holding ? 1+Math.floor(step/Math.PI*(rush ? 2 : 1))%2 : lit ? LIGHTER : 0
          player.setFrame(frame).setFlipX(facing<0).setDisplaySize(big*(2-sy),big*sy)
          player.setPosition(x+(holding ? wave(t*45)*2 : 0), y-size*.55*jumping-bob+big*(1-sy)*.5)
          player.angle = dive ? -90*age/.55 : surf ? -83+wave(t*8)*7
            : facing*(rush ? 24 : holding ? -12 : jumping*14+(moving ? 6 : 0))
          marker.setPosition(x,player.y-size*(surf ? .5 : .78)+wave(t*5)*3)
        }

        // Ogni risposta al giocatore passa di qui: scritte, particelle, suoni e scosse.
        function respond(p,t) {
          const {move}=p, x=player.x, rowing=p.mode==='rowing'
          // Sulla nave le scritte stanno sopra il capitano e lasciano libere le frecce.
          const head=p.mode==='stage' ? top-1 : rowing ? Y(.02) : player.y-size*.95
          if (move?.name==='pogo') {
            const perfect=move.grade===2
            pop(x,head,(perfect ? 'PERFETTO +' : '+')+p.gain)
            fxs.dust(x,player.y+size*.55)
            stain(x,player.y+size*.55)
            if (perfect) {
              fxs.sparks(x,player.y+size*.4)
              cheer=t
            }
            feel.play(perfect ? 'perfect' : 'good')
          } else if (move?.name==='miss') {
            pop(x,player.y+size*.4,'FUORI TEMPO',true)
            feel.play('miss')
          } else if (move?.name==='slam' || move?.name==='bump') impact(x,player.y,p.gain)
          else if (move?.name==='shove') {
            const dir=arrows[move.way]
            if (p.mode==='circle') brace={at:t,dir}
            pop(x,head,(move.grade===2 ? 'PERFETTO +' : 'BUONO +')+p.gain)
            fxs.sparks(x+dir[0]*size*.6,player.y+dir[1]*size*.6)
            fxs.shake(.006,140)
            feel.play('perfect')
          } else if (move?.name==='clash') {
            pop(x,head,'FUORI TEMPO',true)
            fxs.shake(.005,140)
            feel.play('miss')
          } else if (move?.name==='fall') {
            pop(x,head,rowing ? 'IN MARE! TI RIPESCANO' : 'A TERRA! TI RIALZANO',true)
            fxs.dust(x,player.y+size*.5)
            fxs.shake(.009)
            feel.play('hit')
          }
          else if (move?.name==='help') {
            pop(x,head,'SU!')
            feel.play('perfect')
          } else if (move) {
            pop(x,head,(move.name==='mic' ? 'MIC GRAB +' : '+')+p.gain)
            if (move.name!=='surf') feel.play('good')
          }
          if (p.loss != null) {
            pop(x,player.y+size*.5,p.loss ? '−'+p.loss : 'OUCH!',true)
            fxs.shake(p.reaction.kind==='wall' ? .018 : .009)
            feel.play(p.reaction.kind==='wall' ? 'slam' : 'hit')
          }
          celebrate(p,t)
        }

        function impact(x,y,gain) {
          pop(x,y-size*1.1,'+'+gain)
          fxs.debris(x,y)
          fxs.shake(.022,380)
          fxs.freeze(110)
          feel.play('slam')
        }

        // Esito degli imprevisti e della sala accesa.
        const lines={catch:'RILANCIATO!',parry:'SPALLATA!',rescue:'IN PIEDI!',gate:'PALCO APERTO!',ride:'GIRO COMPLETO!',ignored:'NESSUNO L’HA AIUTATO'}
        // Mosher respinto e surfer rilanciato volano via invece di sparire.
        const toss = (f,dx,dy) => {
          const g=this.add.image(f.x,f.y,f.texture.key,f.frame.name).setDisplaySize(size,size)
            .setFlipX(f.flipX).setAngle(f.angle).setDepth(8)
          this.tweens.add({targets:g,x:f.x+dx,y:f.y+dy,angle:f.angle+Math.sign(dx)*300,
            alpha:{value:0,ease:'Quad.easeIn'},duration:750,ease:'Quad.easeOut',onComplete:()=>g.destroy()})
        }
        function answer(name,gain,t) {
          pop(player.x,player.y-size*1.35,lines[name]+(gain ? ' +'+gain : ''),!gain)
          if (!gain) return feel.play('miss')
          cheer=t+.3
          if (name==='ride') fxs.confetti(w,40)
          else fxs.sparks(player.x,player.y-size*.3)
          if (name==='catch') toss(flyer,(flyer.x<w/2 ? 1 : -1)*size*1.6,-size*2.6)
          if (name==='parry') {
            toss(guest,(guest.x<player.x ? -1 : 1)*size*2.6,-size*.9)
            fxs.debris(player.x,player.y)
            fxs.shake(.012)
          }
          feel.play(name==='parry' ? 'slam' : 'win')
        }

        let party=-9, cheered, cheer=-9
        function celebrate(p,t) {
          if (t<party) party=-9 // nuova partita
          for (const {name,gain} of p.deeds) answer(name,gain,t)
          if (p.saved?.time===t) {
            pop(player.x,player.y-size*1.1,'TI HA COPERTO!')
            fxs.dust(player.x,player.y+size*.4)
            feel.play('hit')
          }
          const news=p.outcome?.won && p.outcome.time!==cheered && t-p.outcome.time<.5
          if (news) {
            cheered=p.outcome.time
            cheer=t+.6
            fxs.confetti(w,p.outcome.id==='finale' ? 90 : 36)
            if (!['wall','circle','rowing'].includes(p.outcome.id)) feel.play('win')
          }
          return news
        }

        // Applausi finali: coriandoli continui se il locale è in fiamme.
        function encore(p,t,over) {
          if (!over || level(p.hype)<2 || t-party<.45) return
          party=t
          fxs.confetti(w,48)
        }

        // Nuova partita: pavimento pulito e nessuna traccia della precedente.
        let lastT=0
        function restart() {
          marks.clear()
          trail.length=stains=0
          party=cheer=brace.at=-9
          puff=foam=dip=lean=aisle=0
        }

        let gig, aisle=0
        this.update = (_,ms) => {
          const {p,time:t,walking,beat,over,idle,show}=tick(Math.min(ms/1000,.05),height/width)
          if (idle) return
          gig=show
          const mood = level(p.hype), pos = pose(p,t)
          if (fxs.isFrozen() && !p.move && p.loss == null) return
          if (t<lastT) restart()
          lastT=t
          lights(t,mood,beat)
          floorHeat(p)
          audience(t,pos.x,pos.y,size*[.13,.22,.36][mood],pos.jumping,p,beat.at)
          guide(p,t)
          threats(p,t)
          rituals(p,t)
          followers(p,pos,walking,t,beat.at)
          ground(pos)
          rhythm(p,pos,beat)
          hero(pos,p,walking,t,p.event?.id==='lighters' && p.event.lit && p.mode==='pit')
          if (p.reaction) react(p.reaction,t)
          vocals(p,t)
          respond(p,t)
          encore(p,t,over)
        }
        this.scene.pause()
        ready(this)
      }
    }
    new Phaser.Game({type:Phaser.AUTO, parent, scene, banner:false, backgroundColor:'#130b0d', audio:{noAudio:true},
      scale:{mode:Phaser.Scale.NONE}, input:{keyboard:false,mouse:false,touch:false}})
  })
}
