import Phaser from 'phaser'
import { interiors, roomImage } from './indoors'
import { keepsakes } from './storybook'
import { stickerInk } from './stickers'
import { actorImage } from './travel-outfit'
import { between, distance } from './roads'
import type { Memories, Place, Point } from './state'
import type { Cue } from './voice'

const imageFrom = async (url:string) => {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}
const svgUrl = (svg:string) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
export type RoomHandle = {
  visit(index:number, arrive:()=>void):void; skate():void; animate(key:string):void; refresh():void; destroy():void
}
type Controls = {
  dir:()=>Point; near:(index:number)=>void; choose:(key:Cue)=>void; finished:()=>void; paused:()=>boolean; cross:()=>void
}

export async function openRoom(element:HTMLElement, id:Place, part:0|1, startX:number, life:Memories, control:Controls):Promise<RoomHandle> {
  const {choices, name} = interiors[id][part]
  const toyKeys = [...new Set([...choices.map(c=>c.key), 'star'])]
  const [backdrop, person, ...toys] = await Promise.all([
    imageFrom(roomImage(id,part)), imageFrom(actorImage()),
    ...toyKeys.map(key => imageFrom(svgUrl('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">'+stickerInk(key)+'</svg>')))
  ])
  if (!element.isConnected) throw Error('房间已切换')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const scale = Math.min(2, Math.max(1, element.clientWidth * devicePixelRatio / 900))
  const cones:Point[] = [[260,385],[453,352],[644,417]]
  let pos:Point = [startX,422], target:Point|null = null, arrive:(()=>void)|undefined, near = -1
  let disposed = false, sliding = false, revision = 0, coneIndex = -1
  let scene:Phaser.Scene|undefined, actor:Phaser.GameObjects.Image, shadow:Phaser.GameObjects.Ellipse
  let display:Phaser.GameObjects.Image|undefined, held:Phaser.GameObjects.Image|undefined
  let cone:Phaser.GameObjects.Container|undefined, shoes:Phaser.GameObjects.Container|undefined

  async function refresh() {
    if (!scene || disposed) return
    const serial = ++revision
    const svg = keepsakes(id,part,life)
    const img = svg ? await imageFrom(svgUrl(svg)) : null
    if (serial !== revision || disposed || !scene) return
    if (display) { const old=display.texture.key; display.destroy(); scene.textures.remove(old); display=undefined }
    if (img) {
      const key = 'keepsake-'+serial
      scene.textures.addImage(key,img)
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
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH}, fps:{target:60},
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
          this.add.circle(x,y,7,0xffffff,.94).setStrokeStyle(2,0x846e4c,.85)
          this.add.circle(x,y,3,0xe7ad54)
        }
        shadow=this.add.ellipse(...pos,46,10,0x352c24,.22).setDepth(2)
        actor=this.add.image(...pos,'actor').setOrigin(.5,1).setDepth(3)
        actor.setDisplaySize(133*person.width/person.height,133)
        void refresh()
        this.game.canvas.setAttribute('aria-label',name+'，点物品或用方向键走动')
        this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
          if (control.paused()) return
          const {x,y}=this.cameras.main.getWorldPoint(pointer.x,pointer.y)
          if (coneIndex>=0 && distance([x,y],cones[coneIndex])<57) {moveTo(cones[coneIndex]);return}
          let best=1, selected=-1
          choices.forEach((choice,i)=>{
            const score=Math.hypot((x-choice.object[0])/85,(y-choice.object[1])/64)
            if (score<best) {best=score;selected=i}
          })
          if (selected>=0) control.choose(choices[selected].key)
          else moveTo([Phaser.Math.Clamp(x,34,866),Phaser.Math.Clamp(y,323,480)])
        })
      },
      update(time:number,delta:number) {
        if (!actor || disposed || sliding || control.paused()) return
        const [dx,dy]=control.dir(), step=(coneIndex>=0?330:271)*Math.min(delta,48)/1000
        let moving=false, done:(()=>void)|undefined
        if (dx || dy) {
          target=null;arrive=undefined
          pos=[Phaser.Math.Clamp(pos[0]+dx*step,33,867),Phaser.Math.Clamp(pos[1]+dy*step,323,480)]
          if (dx) actor.setFlipX(dx<0)
          if ((part===0 && dx>0 && pos[0]>=864) || (part===1 && dx<0 && pos[0]<=36)) {control.cross();return}
          moving=true
        } else if (target) {
          const gap=distance(pos,target)
          if (gap<=step) {pos=target;target=null;done=arrive;arrive=undefined}
          else {actor.setFlipX(target[0]<pos[0]);pos=between(pos,target,step/gap)}
          moving=true
        }
        const stride=moving&&!reduced?Math.sin(time/105):0
        const h=112+(pos[1]-323)*.24
        actor.setDisplaySize(h*person.width/person.height,h).setPosition(pos[0],pos[1]-Math.abs(stride)*2.8).setAngle(stride*.9)
        shadow.setPosition(pos[0],pos[1]-2).setScale(h/133)
        held?.setPosition(pos[0]+(actor.flipX?-1:1)*17,actor.y-h*.38)
        shoes?.setPosition(pos[0],actor.y-4)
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
  return {
    visit(index,callback) {
      if (!choices[index]) return
      if (coneIndex>=0) {coneIndex=-1;markCone()}
      moveTo(choices[index].point,()=>{near=index;control.near(index);callback()})
    },
    skate() {
      if (!scene) return
      if (!shoes) {
        const pair=[-7,7].map(x=>scene!.add.image(x,0,'toy-skate').setDisplaySize(16,15))
        shoes=scene.add.container(...pos,pair).setDepth(4)
      }
      coneIndex=0;markCone()
    },
    animate(key) {
      if (!scene||!actor) return
      if (key==='slide'&&!sliding) {
        if (reduced) {pos=[821,378];return}
        sliding=true;target=null;arrive=undefined
        scene.tweens.chain({targets:actor,tweens:[{x:604,y:211,duration:460},{x:679,y:197,duration:180},{x:829,y:318,duration:320,ease:'Sine.easeIn'}],
          onComplete:()=>{pos=[829,358];sliding=false}})
      } else if (key==='basket'||key==='bear'||key==='read') {
        held?.destroy();held=scene.add.image(pos[0]+17,pos[1]-45,'toy-'+key).setDisplaySize(34,34).setDepth(4)
      } else {
        const texture=scene.textures.exists('toy-'+key)?'toy-'+key:'toy-star'
        const item=scene.add.image(pos[0]+27,pos[1]-70,texture).setDisplaySize(32,32).setDepth(5)
        scene.tweens.add({targets:item,y:item.y-38,alpha:0,duration:reduced?220:780,onComplete:()=>item.destroy()})
      }
    },
    refresh(){void refresh()},
    destroy(){disposed=true;arrive=undefined;game.destroy(true)}
  }
}
