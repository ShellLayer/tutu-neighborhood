import Phaser from 'phaser'
import { interiors, roomImage, type RoomAction } from './indoors'
import { keepsakes } from './storybook'
import { artPath, stickerInk } from './stickers'
import { actorImage } from './travel-outfit'
import { childHeightAt, spriteHeight, walkingFigure as figure } from './room-scale'
import { between, distance } from './roads'
import type { Memories, Place, Point } from './state'


const decodedImages = new Map<string, Promise<HTMLImageElement>>()
const imageFrom = (url:string, priority=false) => {
  const cached = priority ? undefined : decodedImages.get(url)
  if (cached) return cached
  const pending = (async () => {
    const image = new Image()
    if (priority) image.fetchPriority = 'high'
    image.src = url
    await image.decode()
    return image
  })()
  if (priority) return pending
  if (decodedImages.size >= 24) decodedImages.delete(decodedImages.keys().next().value!)
  decodedImages.set(url, pending)
  pending.catch(() => { if (decodedImages.get(url) === pending) decodedImages.delete(url) })
  return pending
}
const svgUrl = (svg:string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)

const sideCache = new Map<string, {left:number;right:number}>()
function visibleSides(image:HTMLImageElement) {
  const half = image.width/2
  const canvas = document.createElement('canvas')
  canvas.width=image.width; canvas.height=image.height
  const context=canvas.getContext('2d')
  if (!context) return {left:half,right:half}
  context.drawImage(image,0,0)
  const {data}=context.getImageData(0,0,image.width,image.height)
  let first=image.width, last=-1
  for (let y=0; y<image.height; y++) {
    for (let x=0; x<image.width; x++) {
      if (data[(y*image.width+x)*4+3]<16) continue
      first=Math.min(first,x); last=Math.max(last,x)
    }
  }
  if (last<first) return {left:half,right:half}
  return {left:half-first,right:last+1-half}
}
function cachedSides(image:HTMLImageElement) {
  const cached = sideCache.get(image.src)
  if (cached) return cached
  const sides = visibleSides(image)
  sideCache.set(image.src, sides)
  return sides
}
export type RoomHandle = {
  visit(index:number, arrive:()=>void, hurry?:boolean):void; skate():void; animate(key:string):void; refresh():void; destroy():void
  highlight(key:string|null):void; moving():boolean
}
type Controls = {
  dir:()=>Point; near:(index:number)=>void; choose:(key:RoomAction)=>void; finished:()=>void; paused:()=>boolean; cross:(step:-1|1)=>void
  inspect:(key:string|null)=>void
}

export async function openRoom(element:HTMLElement, id:Place, part:number, startX:number, life:Memories, control:Controls):Promise<RoomHandle> {
  const {choices, name, reference} = interiors[id][part]
  const toyKeys = [...new Set([...choices.map(c=>c.key), 'basket', 'bear', 'star'])]
  const [backdrop, person, ...toys] = await Promise.all([
    imageFrom(roomImage(id,part), true), imageFrom(actorImage()),
    ...toyKeys.map(key => imageFrom(artPath(key)??svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">'+stickerInk(key)+'</svg>')))
  ])
  if (!element.isConnected) throw Error('房间已切换')
  const sides = cachedSides(person)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const scale = Math.min(1.5, Math.max(1, element.clientWidth * devicePixelRatio / 900))
  const cones:Point[] = [[260,385],[453,352],[644,417]]
  let pos:Point = [startX,422], target:Point|null = null, arrive:(()=>void)|undefined, near = -1, hurry = false
  let disposed = false, revision = 0, coneIndex = -1
  let slidePose:{x:number; floorY:number; lift:number}|undefined
  let scene:Phaser.Scene|undefined, actor:Phaser.GameObjects.Image, shadow:Phaser.GameObjects.Ellipse
  let display:Phaser.GameObjects.Image|undefined, held:Phaser.GameObjects.Image|undefined
  let cone:Phaser.GameObjects.Container|undefined, shoes:Phaser.GameObjects.Container|undefined
  let halo:Phaser.GameObjects.Arc|undefined

  function spotAt(x:number,y:number){
    let best=1,selected=-1
    choices.forEach((choice,i)=>{
      const score=Math.hypot((x-choice.object[0])/114,(y-choice.object[1])/88)
      if(score<best){best=score;selected=i}
    })
    return choices[selected]
  }

  function placeActor(footX:number, floorY:number, lift=0, stride=0, breathe=0) {
    const h=childHeightAt(reference,floorY)
    const zoom=spriteHeight(h,figure)/person.height
    const facing=actor.flipX ? -1 : 1
    const left=(actor.flipX?sides.right:sides.left)*zoom+3
    const right=(actor.flipX?sides.left:sides.right)*zoom+3
    // The wardrobe's prop is on the opposite hand. Reserve room for the toy when turning.
    const reach=held?h*.33+3:0
    const x=Phaser.Math.Clamp(footX,Math.max(left,actor.flipX?0:reach),900-Math.max(right,actor.flipX?reach:0))
    const y=floorY-lift-Math.abs(stride)*h*.022
    actor.setPosition(x,y).setScale(zoom*(1-breathe*.45),zoom*(1+breathe)).setAngle(stride*1.25)
    shadow.setPosition(x,floorY-1).setDisplaySize(h*.34,h*.06).setAlpha(1-Math.min(.8,lift/110))
    if(held){
      const height=held.texture.key==='toy-basket'?.34:.41
      held.setPosition(x-facing*h*.21,y-h*height).setDisplaySize(h*.24,h*.24)
    }
    shoes?.setPosition(x,y).setScale(facing*h/100,h/100)
  }

  async function refresh() {
    if (!scene || disposed) return
    const serial = ++revision
    // An SVG loaded as an image cannot fetch its linked WebP files. Composite
    // the artwork and the individual table pictures into one room texture.
    const {svg,pictures}=keepsakes(id,part,life)
    const [drawing, ...images]=await Promise.all([
      svg?imageFrom(svgUrl(svg)):null,
      ...pictures.map(({src})=>imageFrom(src).catch(()=>null))
    ])
    if (serial !== revision || disposed || !scene) return
    if (display) { const old=display.texture.key; display.destroy(); scene.textures.remove(old); display=undefined }
    if (drawing||images.some(Boolean)) {
      const canvas=document.createElement('canvas')
      canvas.width=900;canvas.height=500
      const context=canvas.getContext('2d')!
      if(drawing)context.drawImage(drawing,0,0)
      pictures.forEach(({x,y,size},index)=>{
        const image=images[index]
        if(image)context.drawImage(image,x,y,size,size)
      })
      const key = 'keepsake-'+serial
      scene.textures.addCanvas(key,canvas)
      display=scene.add.image(0,0,key).setOrigin(0).setDepth(1)
    }
  }
  function markCone() {
    cone?.destroy(true); cone=undefined
    if (!scene || coneIndex<0) return
    const [x,y]=cones[coneIndex]
    const base=scene.add.ellipse(0,2,43,13,0xffda6c,.92)
    const shape=scene.add.triangle(0,-11,0,23,10,0,20,23,0xe99242).setStrokeStyle(1.5,0x94512c)
    const stripe=scene.add.rectangle(0,-9,12,4,0xfff1cd)
    cone=scene.add.container(x,y,[base,shape,stripe]).setDepth(3)
    if (!reduced) scene.tweens.add({targets:base,scaleX:1.16,alpha:.58,yoyo:true,repeat:-1,duration:600})
  }
  function nearestStation() {
    const distances=choices.map(choice=>distance(choice.point,pos))
    const min=Math.min(...distances)
    const index=min<61?distances.indexOf(min):-1
    if (near!==index) {near=index;control.near(index)}
  }
  function moveTo(point:Point, onArrival?:()=>void) {target=[...point];arrive=onArrival}
  const game=new Phaser.Game({
    type:Phaser.CANVAS, parent:element, width:Math.round(900*scale), height:Math.round(500*scale),
    banner:false, backgroundColor:'#cdbda5', audio:{noAudio:true},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}, fps:{limit:30},
    scene:{
      create(this:Phaser.Scene) {
        if (disposed) return
        scene=this
        this.cameras.main.setOrigin(0,0).setZoom(scale)
        this.textures.addImage('room',backdrop); this.textures.addImage('actor',person)
        toyKeys.forEach((key,i)=>this.textures.addImage('toy-'+key,toys[i]))
        this.add.image(0,0,'room').setOrigin(0).setDisplaySize(900,500)
        for (const choice of choices) {
          const [x,y]=choice.object
          this.add.circle(x,y,32,0xfffae8,.97).setStrokeStyle(3,0x816442)
          this.add.image(x,y,'toy-'+choice.key).setDisplaySize(53,53)
        }
        halo=this.add.circle(0,0,36,0xffffdd,.08).setStrokeStyle(5,0xffc44f).setDepth(5).setVisible(false)
        shadow=this.add.ellipse(...pos,46,10,0x352c24,.22).setDepth(2)
        actor=this.add.image(...pos,'actor').setOrigin(.5,figure.sole).setDepth(3)
        if (life.held) held=this.add.image(...pos,'toy-'+life.held).setDepth(4)
        placeActor(...pos)
        void refresh()
        this.game.canvas.setAttribute('aria-label',name+'，点物品或用方向键走动')
        const canvas=this.game.canvas
        canvas.addEventListener('pointermove',event=>{
          if(event.pointerType!=='mouse'||event.buttons||control.paused())return
          const box=canvas.getBoundingClientRect()
          const spot=spotAt((event.clientX-box.left)*900/box.width,(event.clientY-box.top)*500/box.height)
          canvas.style.cursor=spot?'pointer':''
          control.inspect(spot?.key??null)
        })
        canvas.addEventListener('pointerleave',()=>control.inspect(null))
        this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
          if (control.paused()) return
          const {x,y}=this.cameras.main.getWorldPoint(pointer.x,pointer.y)
          if (!reduced) {
            const ripple=this.add.circle(x,y,10,0xfff3c4,.42).setStrokeStyle(3,0xffcf63,.85).setDepth(5)
            this.tweens.add({targets:ripple,scale:2.4,alpha:0,duration:380,ease:'Sine.easeOut',onComplete:()=>ripple.destroy()})
          }
          if (coneIndex>=0 && distance([x,y],cones[coneIndex])<57) {moveTo(cones[coneIndex]);return}
          const selected=spotAt(x,y)
          if (selected) control.choose(selected.key)
          else moveTo([Phaser.Math.Clamp(x,34,866),Phaser.Math.Clamp(y,323,480)])
        })
      },
      update(time:number,delta:number) {
        if (!actor || disposed || control.paused()) return
        if (slidePose) {
          placeActor(slidePose.x,slidePose.floorY,slidePose.lift)
          return
        }
        const [dx,dy]=control.dir(), step=(coneIndex>=0?330:271)*(hurry?2.7:1)*Math.min(delta,48)/1000
        let moving=false, done:(()=>void)|undefined
        if (dx || dy) {
          hurry = false
          target=null;arrive=undefined
          pos=[Phaser.Math.Clamp(pos[0]+dx*step,33,867),Phaser.Math.Clamp(pos[1]+dy*step,323,480)]
          if (dx) actor.setFlipX(dx<0)
          if(dx>0 && pos[0]>=864 && part+1<interiors[id].length){control.cross(1);return}
          if(dx<0 && pos[0]<=36 && part>0){control.cross(-1);return}
          moving=true
        } else if (target) {
          const gap=distance(pos,target)
          if (gap<=step) {pos=target;target=null;done=arrive;arrive=undefined;hurry=false}
          else {actor.setFlipX(target[0]<pos[0]);pos=between(pos,target,step/gap)}
          moving=true
        }
        const stride=moving&&!reduced?Math.sin(time/105):0
        const breathe=!moving&&!reduced?Math.sin(time/620)*.012:0
        placeActor(...pos,0,stride,breathe)
        nearestStation()
        done?.()
        if (coneIndex>=0 && distance(pos,cones[coneIndex])<34) {
          coneIndex++
          if (coneIndex===cones.length) {coneIndex=-1;control.finished()}
          markCone()
        }
      }
    }
  })
  const syncLoop=()=>{
    if(disposed)return
    if(control.paused())game.loop.sleep()
    else if(!game.loop.running)game.loop.wake()
  }
  const loopTimer=window.setInterval(syncLoop,200)
  document.addEventListener('visibilitychange',syncLoop)
  return {
    highlight(key){
      const choice=choices.find(item=>item.key===key)
      if(choice)halo?.setPosition(...choice.object).setVisible(true)
      else halo?.setVisible(false)
    },
    moving:()=>!!target||!!slidePose||coneIndex>=0,
    visit(index,callback,fast=false) {
      if (!choices[index]) return
      if (coneIndex>=0) {coneIndex=-1;markCone()}
      hurry = fast
      moveTo(choices[index].point,()=>{near=index;control.near(index);callback()})
    },
    skate() {
      if (!scene) return
      if (!shoes) {
        const pair=figure.feet.map(([x,y])=>scene!.add.image(x*100,y*100-3,'toy-skate').setDisplaySize(15,12))
        shoes=scene.add.container(...pos,pair).setDepth(4)
        placeActor(...pos)
      }
      coneIndex=0;markCone()
    },
    animate(key) {
      if (!scene||!actor) return
      if (key==='slide'&&!slidePose) {
        target=null;arrive=undefined;actor.setFlipX(false)
        const landing:Point=[846,355]
        if (reduced) {pos=landing;placeActor(...pos);return}
        // Elevation on the slide changes the feet's screen Y, not the child's distance from the camera.
        slidePose={x:pos[0],floorY:pos[1],lift:0}
        scene.tweens.chain({targets:slidePose,tweens:[
          {x:550,floorY:337,lift:0,duration:360},
          {x:601,floorY:324,lift:91,duration:440},
          {x:747,floorY:324,lift:91,duration:230},
          {x:841,floorY:336,lift:12,duration:340,ease:'Sine.easeIn'},
          {x:landing[0],floorY:landing[1],lift:0,duration:150}
        ],onComplete:()=>{pos=landing;slidePose=undefined}})
      } else if (key==='basket'||key==='bear'||key==='read') {
        held?.destroy();held=scene.add.image(actor.x,actor.y,'toy-'+key).setDepth(4)
        placeActor(...pos)
      } else {
        const texture=scene.textures.exists('toy-'+key)?'toy-'+key:'toy-star'
        const h=childHeightAt(reference,pos[1])
        const item=scene.add.image(actor.x+(actor.flipX?-1:1)*h*.22,actor.y-h*.54,texture).setDisplaySize(h*.24,h*.24).setDepth(5)
        scene.tweens.add({targets:item,y:item.y-h*.28,alpha:0,duration:reduced?220:780,onComplete:()=>item.destroy()})
      }
    },
    refresh(){void refresh()},
    destroy(){disposed=true;arrive=undefined;window.clearInterval(loopTimer);document.removeEventListener('visibilitychange',syncLoop);game.destroy(true)}
  }
}
