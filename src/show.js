import Phaser from 'phaser'
import { paintFans, paintFloor, LIGHTER, lighterTip } from './art.js'
import { double, hands, micEdge, micLive, callDuration } from './pit.js'
import { spill, bonusAt, orbit, ring, wallGo } from './challenges.js'

const lime = 0xddff19, PACK = 16
const wave = Math.sin
const unit = n => Phaser.Math.Clamp(n,0,1)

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
        const cues = this.add.graphics().setDepth(3)
        const contact = this.add.graphics().setDepth(6.25)
        const glow = this.add.graphics().setDepth(3.5).setBlendMode(Phaser.BlendModes.ADD)
        const guest = fan(7).setDepth(5)
        const support = Array.from({length: 9}, (_,i) => fan(1+i%6,4).setDepth(4))
        const player = fan(0).setDepth(6)
        const marker = this.add.triangle(0,0,0,0,18,0,9,10,lime).setStrokeStyle(2,0x151011).setDepth(7)
        let w,h,top,size,left,width,height
        const X = n => left + n*width
        const Y = n => top + size*.37 + n*height

        const layout = () => {
          if (!parent.clientWidth || !parent.clientHeight) return
          w = parent.clientWidth
          h = parent.clientHeight
          this.scale.resize(w,h)
          size = Math.min(w*.213,h*.155)
          left = Math.max(size*.6, w*.09)
          top = Phaser.Math.Clamp(w/3,h*.235,h*.36)
          width = w-left*2
          height = h-top-Math.min(h*.2,148)-size*.48
          const bgWidth = Math.max(w,top*2.35)
          stage.setDisplaySize(bgWidth,top).setX((w-bgWidth)/2)
          bg.setPosition(0,top).setDisplaySize(w,h-top)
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
              f.setDisplaySize(size*.77,size*.77).setTint(0xe69780)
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
            fontFamily:'Anton, sans-serif', fontSize: Math.max(19,Math.min(34,size*.38))+'px',
            color:loss ? '#ff6745' : '#ddff19',stroke:'#100d15',strokeThickness:5
          }).setOrigin(.5).setDepth(9).setAngle(-7)
          label.x=Phaser.Math.Clamp(x,label.width/2,w-label.width/2)
          this.tweens.add({targets:label,y:y+(loss || y<top ? 1 : -1)*size*.86,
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

        function threats(p,t) {
          const r=p.risk
          cues.clear()
          contact.clear()
          guest.setVisible(!!r)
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

        function rituals(e,t) {
          if (e?.task==='Resta nel cerchio') {
            const o=orbit(t), x=X(o.x), y=Y(o.y)+size*.44, rx=width*ring.rx*2, ry=height*ring.ry*2
            cues.lineStyle(2,lime,.35).strokeEllipse(X(.5),Y(.55)+size*.44,width*.5,height*.4)
            cues.fillStyle(lime,.32).fillEllipse(x,y,rx,ry)
            cues.lineStyle(4,lime,.7+.3*wave(t*12)).strokeEllipse(x,y,rx,ry)
          }
          if (e?.task==='Carica al centro') {
            const go=t>=e.at+wallGo
            cues.fillStyle(lime,go ? .3+.1*wave(t*20) : .08).fillRect(X(.42),top,width*.16,h-top)
            cues.lineStyle(3,lime,.8).strokeRect(X(.42),top,width*.16,h-top)
          }
          glow.clear()
          if (e?.task==='Stai fermo') {
            const dark=unit(Math.min(t-e.at,e.at+callDuration-t)/1.5)
            fx.fillStyle(0x07040c,.5*dark).fillRect(0,top,w,h-top)
            for(const f of crowd.getChildren()) if (f.frame.name===LIGHTER) flame(f,size*.77,t)
            if (player.frame.name===LIGHTER) flame(player,size,t)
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

        function react(r,t) {
          const a=unit((t-r.start)/r.duration)
          if (r.kind==='beer') slip(r,a,t)
          if (r.kind==='mosher') recoil(r,a)
          if (r.kind==='security') eject(r,a)
          guest.setDisplaySize(size,size)
          marker.setPosition(player.x,player.y-size*.62)
        }

        // Wall of death: la folla si apre ai lati e al via si richiude al centro.
        // Wall of death: 1 folla aperta ai lati, -1 folla richiusa al centro dopo il via.
        const fade = (e,t) => unit(Math.min(t-e.at,e.at+callDuration-t))
        const split = (e,t) => e?.task!=='Carica al centro' ? 0 : fade(e,t)*(1-2*unit((t-e.at-wallGo)/.9)**2)

        // Posizione di corsa nel pit: due anelli che girano con il cerchio o due muri che si scontrano.
        function runner(e,t,{slot,x}) {
          if (slot===undefined) return
          if (e?.task==='Resta nel cerchio') {
            const o=orbit(t+(slot+1)*2*Math.PI/(PACK+1)/.9), r=slot%2 ? 1.45 : 1
            return {x:.5+(o.x-.5)*r, y:.55+(o.y-.55)*r}
          }
          if (e?.task==='Carica al centro') {
            const side=Math.sign(x-X(.5)) || 1
            return {x:.5+side*(.05+.33*Math.max(0,split(e,t))+.02*wave(t*7+slot)), y:.12+.78*(slot*5%PACK)/PACK}
          }
        }

        function audience(t, x, y, pulse, jumping, e) {
          const gap = split(e,t)*size*.8, lit = e?.task==='Stai fermo', s = size*.77
          for(const f of crowd.getChildren()) {
            const {x:ox,y:oy,phase,frame,kind,lag,flip,slot} = f.home
            const dx=ox-x, dy=oy-y, dist=Math.max(1,Math.hypot(dx,dy))
            const push=Math.max(0,size*(.67+jumping*.45)-dist)
            const beat=t*9+phase%1*.6, raised=lit && t-e.at>lag
            // Salto a mezza sinusoide con pausa a terra, schiacciato all'atterraggio.
            const hop=raised || kind!=='jump' ? 0 : Math.max(0,wave(beat))
            const land=kind==='jump' && !raised ? Math.max(0,-wave(beat))**4 : 0
            const swing=raised ? 9*wave(t*1.7+ox/w*2) : kind==='bang' ? wave(beat*2)*(pulse/size)*50 : 5*wave(t*2+phase)
            f.setFrame(raised ? LIGHTER : frame).setTint(lit ? 0x9c6658 : 0xe69780).setDisplaySize(s*(1+land*.08),s*(1+hop*.06-land*.1))
            f.setPosition(ox+wave(t*1.3+phase)*size*.06+push*dx/dist+Math.sign(ox-X(.5))*gap,
              oy-hop*pulse+land*s*.05+push*dy/dist)
            f.angle = swing + dx/dist*push*.28
            const run=runner(e,t,f.home), k=run ? fade(e,t) : 0
            if (k) {
              f.setPosition(f.x+(X(run.x)-f.x)*k,f.y+(Y(run.y)-f.y)*k)
              if (k>.3) f.setFrame(1+Math.floor(t*11+slot)%2)
            }
            const dir=f.x-(f.home.last ?? f.x)
            f.home.last=f.x
            f.setFlipX(k && Math.abs(dir)>.3 ? dir<0 : flip).setDepth(1+f.y/h)
            if (k) f.angle=Math.sign(dir)*8*k
          }
          band.forEach((f,i)=>{
            const s = Math.min(top*.49,w*.218)
            f.setDisplaySize(s,s).setFlipX(i===2)
            f.setPosition(w*[.14,.39,.87][i],top*.65+wave(t*12+i)*s*.035)
            f.angle = wave(t*9+i) * (i===1 ? 4 : 11)
          })
        }

        function singerX(p) {
          const home=X(.71)
          if (p.mode!=='stage' && p.reaction?.kind!=='security') return home
          const beside=Math.min(w-size*.4,X(p.x)+size*.76)
          return home+(beside-home)*unit((p.x-.5)/(micEdge-.5))
        }

        function vocals(p,t) {
          const offer=micLive(p,t), x=singerX(p)
          const shout=p.mode==='stage' && t-p.micAt<.38
          const y = top-size*.49+wave(t*13)*size*.045
          singer.setPosition(x,y).setDisplaySize(size,size).setFrame(1+Math.floor(t*5)%2)
          singer.setAngle(shout ? -21 : (offer ? -10 : 0)+wave(t*9)*7)
          const mx = shout ? (player.x+x)/2 : x-size*(offer ? .39 : .18)
          if (shout) player.setFrame(7).setAngle(18+wave(t*32)*4)
          mic.setDepth(shout ? 6.5 : 2.5)
          microphone(mx,y-size*.035,x,t,offer || shout)
        }

        function microphone(mx,my,x,t,lit) {
          const ink=0x100d15
          mic.clear()
          mic.lineStyle(3,ink).beginPath().moveTo(mx,my).lineTo(mx+size*.22,my+size*.4)
            .lineTo(x+size*.48,top).strokePath()
          mic.lineStyle(size*.1,ink).lineBetween(mx,my,mx+size*.15,my+size*.25)
          mic.fillStyle(0xfa9964).fillCircle(mx+size*.1,my+size*.17,size*.07)
          mic.fillStyle(ink).fillCircle(mx,my,size*.13)
          mic.fillStyle(lit ? lime : 0xffefd7).fillCircle(mx,my,size*.09)
          mic.lineStyle(1.5,ink).lineBetween(mx-size*.07,my+2,mx+size*.07,my-2)
            .lineBetween(mx-2,my-size*.07,mx+2,my+size*.07)
          if (lit) {
            mic.lineStyle(3,lime)
            for(let i=-1;i<=1;i++) mic.lineBetween(mx+i*size*.14,my-size*.18,
              mx+i*size*.25,my-size*(.3+.04*wave(20*t)))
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
            fx.fillStyle(lime,.85)
            for (let i=-1;i<=1;i++) {
              const x=X(.5+i*.08), y=top+5+wave(t*5)*3
              fx.fillTriangle(x-7,y+6,x,y,x+7,y+6)
            }
          }
        }

        function pose(p,t) {
          const age = t-p.last, stageMode = p.mode==='stage'
          const surf = p.mode==='surf', dive = p.mode==='dive'
          const jumping = p.mode==='pit' && age<.36 ? Math.sin(age/.36*Math.PI) : 0
          let x=X(p.x), y=stageMode ? top-size*.42 : Y(p.y)
          if (dive) {
            const a=age/.55
            x += (X(hands(.14))-x)*a
            y=top + (Y(.14)-top)*a-size*(.45+wave(a*Math.PI))
          }
          return { x, y, age, dive, surf, jumping }
        }

        function lights(t,beat) {
          fx.clear()
          if (beat) fx.fillStyle(0xff1802,.19+.06*wave(t*9)).fillRect(0,0,w,h)
          for (const dir of [-1,1]) {
            const aim = w*(.5+dir*.22*wave(t*1.8))
            fx.fillStyle(beat ? lime : 0xff9d64,beat ? .18 : .08)
            fx.fillTriangle(w*(.5+dir*.40),top*.14,aim-size,h,aim+size,h)
          }
          stage.setTint(beat ? 0xff9977 : 0xffffff)
        }

        function ground({x,y,age,surf,dive,jumping}) {
          if (!surf && !dive) {
            const k=1-jumping*.35 // l'ombra si stringe mentre sei in aria
            fx.fillStyle(0x0b0810,.65*k).fillEllipse(x,y+size*.45,size*.86*k,size*.24*k)
            fx.lineStyle(3,lime,.85).strokeEllipse(x,y+size*.45,size*.88,size*.25)
            if (jumping) fx.lineStyle(4,lime,1-age/.36).strokeEllipse(x,y+size*.44,size*(1+age*4),size*(.35+age*2))
          }
        }

        let facing=1, lastX=0
        function hero({x,y,age,surf,dive,jumping}, walking,t,lit) {
          if (Math.abs(x-lastX)>.5) facing=Math.sign(x-lastX)
          lastX=x
          if (surf) y -= size*.31
          const step=t*11, moving=walking && !jumping && !surf && !dive
          const bob=moving ? Math.abs(wave(step))*size*.06 : 0
          // Stretch in salita, squash all'atterraggio, respiro da fermo.
          const land=age>=.36 && age<.5 && !surf && !dive ? wave((age-.36)/.14*Math.PI) : 0
          const sy=1+jumping*.1-land*.16+(moving || jumping ? 0 : .02*wave(t*3))
          const frame = surf || dive || jumping ? 3 : moving ? 1+Math.floor(step/Math.PI)%2 : lit ? LIGHTER : 0
          player.setFrame(frame).setFlipX(facing<0).setDisplaySize(size*(2-sy),size*sy)
          player.setPosition(x, y-size*.5*jumping-bob+size*(1-sy)*.5)
          player.angle = dive ? -90*age/.55 : surf ? -83+wave(t*8)*7 : facing*(jumping*14+(moving ? 6 : 0))
          marker.setPosition(x,player.y-size*(surf ? .46 : .62)+wave(t*5)*3)
        }

        function points(p,t) {
          if (p.gain) {
            const extra = p.comboWon ? '  COMBO +' + bonusAt(t) : ''
            const grabbing = p.micAt===t && p.mode==='stage'
            const y = p.mode==='stage' ? top-1 : player.y-size*.84
            pop(player.x,y,(grabbing ? 'MIC GRAB +' : '+')+p.gain+extra)
          }
          if (p.loss != null) pop(player.x,player.y+size*.48,p.loss ? '−'+p.loss : 'OUCH!',true)
        }

        this.update = (_,ms) => {
          const {p,time:t,walking}=tick(Math.min(ms/1000,.05),height/width)
          const pos = pose(p,t)
          const beat = double(t)
          lights(t,beat)
          audience(t,pos.x,pos.y,size*(beat ? .32 : .15),pos.jumping,p.event)
          guide(p,t)
          threats(p,t)
          rituals(p.event,t)
          ground(pos)
          hero(pos,walking,t,p.event?.task==='Stai fermo' && p.mode==='pit')
          if (p.reaction) react(p.reaction,t)
          vocals(p,t)
          points(p,t)
        }
        this.scene.pause()
        ready(this)
      }
    }
    new Phaser.Game({type:Phaser.CANVAS, parent, scene, banner:false, audio:{noAudio:true},
      scale:{mode:Phaser.Scale.NONE}, input:{keyboard:false,mouse:false,touch:false}})
  })
}
