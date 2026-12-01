import Phaser from 'phaser'
import { child } from './art'
import { playChoices, rooms } from './indoors'
import { roomArt } from './storybook'
import { stickerInk } from './stickers'
import { between, distance } from './roads'
import type { Memories, Place, Point } from './state'
import type { Cue } from './voice'

function picture(svg:string) {
  const image=new Image()
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg)
  return image.decode().then(()=>image)
}
export type RoomHandle = {
  visit(index:number,arrive:()=>void):void; skate():void; animate(key:string):void; refresh():void; destroy():void
}
type Controls = { dir:()=>Point; near:(index:number)=>void; choose:(key:Cue)=>void; finished:()=>void; paused:()=>boolean }
export async function openRoom(element:HTMLElement,id:Place,life:Memories,control:Controls):Promise<RoomHandle>{
  const stickers=Array.from(new Set([...playChoices[id].map(choice=>choice.key),'star']))
  const [backdrop,person,...pictures]=await Promise.all([
    picture(roomArt(id,life)),
    picture('<svg xmlns="http://www.w3.org/2000/svg" width="140" height="190" viewBox="0 0 70 95">'+child()+'</svg>'),
    ...stickers.map(key=>picture('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 64 64">'+stickerInk(key)+'</svg>'))
  ])
  const stations=rooms[id],cones:Point[]=[[342,388],[454,355],[541,413]]
  const renderScale=Math.min(2,Math.max(1,Math.ceil(element.clientWidth*window.devicePixelRatio/900*2)/2))
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let pos:Point=[446,424],target:Point|null=null,afterWalk:(()=>void)|undefined
  let closest=-2,skating=-1,sliding=false,disposed=false,revision=0
  let scene:Phaser.Scene|undefined,bg:Phaser.GameObjects.Image,actor:Phaser.GameObjects.Image,cone:Phaser.GameObjects.Container|undefined
  let held:Phaser.GameObjects.Image|undefined
  let skates:Phaser.GameObjects.Container|undefined
  type HandToy='basket'|'read'|'bear'
  const homeToys:Partial<Record<HandToy,Phaser.GameObjects.Image>>={}
  let carried:HandToy='bear'
  function hold(key:HandToy){
    if(!scene)return
    homeToys[carried]?.setVisible(true)
    homeToys[key]?.setVisible(false)
    carried=key
    held?.destroy()
    const size=key==='basket'?32:37
    held=scene.add.image(pos[0],pos[1]-32,'toy-'+key).setDisplaySize(size,size).setDepth(4)
  }
  function wearSkates(){
    if(!scene||skates)return
    const left=scene.add.image(-9,-4,'toy-skate').setDisplaySize(21,19).setFlipX(true)
    const right=scene.add.image(10,-4,'toy-skate').setDisplaySize(21,19)
    skates=scene.add.container(pos[0],pos[1],[left,right]).setDepth(4)
  }
  function nextCone(){
    if(!scene)return
    cone?.destroy(true);cone=undefined
    if(skating<0)return
    const spot=cones[skating],halo=scene.add.ellipse(0,3,61,20,0xffdc79,.82).setStrokeStyle(3,0xfff5ca)
    const base=scene.add.ellipse(0,1,35,10,0xd48159).setStrokeStyle(2,0x9d7356)
    const shape=scene.add.triangle(0,-12,0,26,12,0,24,26,0xee9d5a).setStrokeStyle(2,0x98704f)
    const band=scene.add.rectangle(0,-12,13,4,0xffe9bb)
    cone=scene.add.container(spot[0],spot[1],[halo,base,shape,band]).setDepth(3)
    if(!reduced)scene.tweens.add({targets:halo,scaleX:1.12,alpha:.48,yoyo:true,repeat:-1,duration:600})
  }
  function floatItem(key:string,from:Point,to:Point){
    if(!scene)return
    const image=scene.add.image(from[0],from[1],scene.textures.exists('toy-'+key)?'toy-'+key:'toy-star').setDisplaySize(46,46).setDepth(6)
    scene.tweens.add({targets:image,x:to[0],y:to[1],angle:reduced?0:9,alpha:0,delay:150,duration:reduced?250:700,ease:'Sine.easeInOut',onComplete:()=>image.destroy()})
  }
  const game=new Phaser.Game({
    type:Phaser.CANVAS,parent:element,width:900*renderScale,height:500*renderScale,banner:false,backgroundColor:'#e7d8b5',audio:{noAudio:true},
    scale:{mode:Phaser.Scale.FIT,autoCenter:Phaser.Scale.CENTER_BOTH},fps:{target:60},
    scene:{
      create(this:Phaser.Scene){
        this.cameras.main.setOrigin(0,0).setZoom(renderScale)
        scene=this;this.textures.addImage('backdrop',backdrop);this.textures.addImage('child',person)
        stickers.forEach((name,index)=>this.textures.addImage('toy-'+name,pictures[index]))
        bg=this.add.image(0,0,'backdrop').setOrigin(0).setDisplaySize(900,500)
        if(id==='home'){
          homeToys.basket=this.add.image(135,224,'toy-basket').setDisplaySize(82,82).setAngle(-6)
          homeToys.bear=this.add.image(310,258,'toy-bear').setDisplaySize(80,80).setAngle(4)
          homeToys.read=this.add.image(665,256,'toy-read').setDisplaySize(72,72).setAngle(-12)
        }
        if(id==='market'){
          const big=this.add.image(636,218,'toy-fish').setDisplaySize(65,65).setAngle(-5)
          const small=this.add.image(708,207,'toy-fish').setDisplaySize(40,40).setFlipX(true).setAngle(5)
          if(!reduced){
            this.tweens.add({targets:big,x:620,y:213,angle:1,duration:2700,ease:'Sine.easeInOut',yoyo:true,repeat:-1})
            this.tweens.add({targets:small,x:721,y:213,angle:0,duration:2100,ease:'Sine.easeInOut',yoyo:true,repeat:-1})
          }
        }
        actor=this.add.image(...pos,'child').setOrigin(.5,.93).setDisplaySize(74,100).setDepth(2)
        this.game.canvas.setAttribute('aria-label','兔兔的绘本场景，也可以使用画面旁的大图标玩')
        this.input.on('pointerdown',(pointer:Phaser.Input.Pointer)=>{
          if(control.paused())return
          const world=this.cameras.main.getWorldPoint(pointer.x,pointer.y)
          const point:Point=[world.x,world.y]
          if(skating>=0&&distance(point,cones[skating])<55){afterWalk=undefined;target=[...cones[skating]];return}
          const choice=playChoices[id].find(({bounds:[left,top,width,height]})=>point[0]>=left&&point[0]<=left+width&&point[1]>=top&&point[1]<=top+height)
          if(choice){control.choose(choice.key);return}
          afterWalk=undefined
          target=[Phaser.Math.Clamp(point[0],36,864),Phaser.Math.Clamp(point[1],306,475)]
        })
      },
      update(time:number,delta:number){
        if(!actor||disposed||sliding||control.paused())return
        const vector=control.dir(),step=(skating>=0?330:266)*Math.min(delta,48)/1000
        let moving=false,arrive:(()=>void)|undefined
        if(vector[0]||vector[1]){
          target=null;afterWalk=undefined
          pos=[Phaser.Math.Clamp(pos[0]+vector[0]*step,36,864),Phaser.Math.Clamp(pos[1]+vector[1]*step,306,475)]
          if(vector[0])actor.setFlipX(vector[0]<0);moving=true
        }else if(target){
          const gap=distance(pos,target)
          if(gap<=step){pos=target;target=null;arrive=afterWalk;afterWalk=undefined}
          else{actor.setFlipX(target[0]<pos[0]);pos=between(pos,target,step/gap)}
          moving=true
        }
        actor.setPosition(pos[0],pos[1]-(moving&&!reduced?Math.abs(Math.sin(time/110))*2.4:0))
        if(held){
          const offset=carried==='basket'?22:4
          held.setPosition(actor.x+(actor.flipX?-offset:offset),actor.y-(carried==='basket'?21:33))
        }
        skates?.setPosition(actor.x,actor.y)
        const nearest=stations.map(spot=>distance(spot.point,pos))
        const index=Math.min(...nearest)<62?nearest.indexOf(Math.min(...nearest)):-1
        if(index!==closest){closest=index;control.near(index)}
        arrive?.()
        if(skating>=0&&distance(pos,cones[skating])<34){
          skating++
          if(skating===cones.length){skating=-1;control.finished()}
          nextCone()
        }
      }
    }
  })
  return {
    visit(index,arrive){if(stations[index]){if(id==='mall'){skating=-1;nextCone()}target=[...stations[index].point];afterWalk=arrive}},
    skate(){wearSkates();skating=0;nextCone()},
    animate(key){
      if(!scene||!actor)return
      if(key==='slide'&&!sliding){
        if(reduced){pos=[762,342];return}
        sliding=true;target=null;afterWalk=undefined
        scene.tweens.chain({targets:actor,tweens:[{x:601,y:169,duration:450,ease:'Sine.easeInOut'},{x:655,y:182,duration:140},{x:748,y:262,duration:300,ease:'Sine.easeIn'},{x:768,y:342,duration:210}],onComplete:()=>{pos=[768,342];sliding=false}})
      }else if(key==='bear'||key==='read'||key==='basket'){
        hold(key)
      }else if(key==='tomato'||key==='greens'){
        const image=scene.add.image(key==='tomato'?183:322,211,'toy-'+key).setDisplaySize(36,36).setDepth(4)
        const pointer=scene.add.rectangle(76,198,2.5,10,0xa94e35).setOrigin(.5,1).setDepth(4)
        scene.tweens.add({targets:pointer,angle:79,yoyo:true,repeat:1,duration:155,onComplete:()=>pointer.destroy()})
        scene.tweens.chain({targets:image,tweens:[{x:76,y:166,duration:230},{y:163,duration:210},{x:pos[0],y:pos[1]-36,alpha:0,duration:370}],onComplete:()=>image.destroy()})
      }else if(key==='fish'){
        for(let index=0;index<5;index++){
          const bubble=scene.add.circle(654+(index%2)*9,207-index*3,4+index%3,0xe4faf0,.85).setStrokeStyle(1.5,0x79afa8)
          scene.tweens.add({targets:bubble,y:153,alpha:0,delay:index*110,duration:660,onComplete:()=>bubble.destroy()})
        }
      }else floatItem(key,[pos[0]+37,pos[1]-52],[pos[0]+41,pos[1]-115])
    },
    async refresh(){
      if((id!=='grand'&&id!=='home')||!scene||!bg)return
      const stamp=++revision,image=await picture(roomArt(id,life))
      if(disposed||stamp!==revision||!scene)return
      const key='backdrop-'+stamp,old=bg.texture.key;scene.textures.addImage(key,image);bg.setTexture(key).setDisplaySize(900,500);scene.textures.remove(old)
    },
    destroy(){disposed=true;afterWalk=undefined;game.destroy(true)}
  }
}
