const symbols:Record<string,string>={
  '🎒':'backpack','🏡':'home','📒':'patientBook','🚌':'bus','🏫':'kindergarten','👋':'handHold','🛋️':'moonPillow',
  '🛒':'cart','🛍️':'paperBag','🧾':'register','⚖️':'scale','🎁':'giftBox','🌙':'moon','🛏️':'napPillow',
  '🛁':'tub','🦆':'duck','🏐':'playBall','🪥':'toothbrush','🍚':'friedRice','🍳':'tomatoEgg',
  '🐦‍⬛':'pigeon','🪽':'flying','🕊️':'dove','🐢':'turtle','🐠':'clownfish','🪼':'jelly','🌟':'starfish',
  '🐿️':'squirrel','🌰':'acorn','🌲':'pinecone','🐦':'bluebird','🦋':'butterfly','🐝':'bee','🐸':'frog','🪷':'lotus',
  '🏀':'basketball','⚽':'ball','🏅':'medal','👟':'shoe','⚱️':'bronze','🏺':'pot','🔔':'bell',
  '🎭':'curtains','🎹':'piano','🎻':'violin','🥁':'drum','🎨':'palette','🖼️':'painting','🖌️':'brush',
  '👵🏻':'grandma','👩🏻':'mother','👴🏻':'grandpa','👨🏻':'father','🎀':'bow','💗':'heart','🥚':'egg',
  '🪁':'kite','🫧':'bubbles','🍎':'apple','🍐':'pear','🍒':'cherry','🌻':'sunflower','💐':'bouquet',
  '🍲':'cooking','🧑🏻‍⚕️':'stethoscope','🥢':'sticks','🩺':'stethoscope','🎫':'ticket',
  '🛼':'skate','🍦':'ice','🍭':'lollipop','🥪':'sandwich','🌽':'corn','🐟':'goldfish',
  '🐞':'bug','🐌':'snail','🪺':'nest','🐚':'shell','📚':'book','🥟':'dumpling',
  '☁️':'cloud','⭐':'star','🔶':'diamond','🌀':'ripple','🛌':'quilt','🚲':'bicycle','📻':'radio',
  '🐘':'elephant','🦊':'fox','🐋':'whale','🌹':'rose','🪑':'chair','👁️':'eye','👂':'ear','🎵':'musicNote',
  '📏':'ruler','🥣':'porridge','🐰':'bunny','🌳':'tree','🌊':'wave','🍃':'leaf','🦜':'parrot','🪶':'feather',
  '🐣':'chick','🪨':'stone','⛲':'fountain','🔖':'bookmark','👨‍🍳':'chef','⚙️':'gear','🏰':'castle',
  '🏭':'ersha','🏥':'hospital','🌈':'rainbow','🧱':'brick','🍁':'leaf','🧼':'bubbles','🧸':'teddy',
  '🥬':'cabbage','🔴':'redChecker','🌷':'blossom','🍊':'orangeFruit','🍜':'noodles','🍽️':'dinner','🥯':'bun',
  '🌸':'blossom','☀️':'sunflower','🦶🏻':'foot','🦶':'foot','🥄':'spoon','🪜':'ladder','💧':'drop','🏠':'home','🫂':'handHold','🙈':'teddy','🛝':'slide','💦':'drop','✨':'star','💤':'moon','〰️':'noodles','🟫':'brick','🔺':'redRoof','🟦':'blueCube','🟨':'yellowArch','🟠':'orangePaint',
  '🟣':'purplePaint','🟢':'greenPaint','🔵':'blueChecker',
  '🧺':'basket','✋':'waveHand','🔊':'ear','👧🏻':'bunny','🌾':'wheat','🟡':'dough',
  '🥐':'bun','🥻':'quilt','✿':'blossom','♩':'musicNote','♪':'musicNote','♫':'musicNote','♬':'musicNote',
  '🧻':'tissue','🧣':'scarf'
}
const icons:Record<string,string>={
  schoolRun:'backpack',schoolHello:'teacher',schoolPickup:'handHold',dayStory:'lunchBag',
  checkIn:'patientBook',doctorVisit:'doctor',eyeMatch:'nurse',clinicRest:'moonPillow',braveSticker:'courage',
  goShopping:'cart',shopList:'groceryList',cashier:'register',packing:'paperBag',weighVeg:'scale',
  fruitShop:'fruits',toyShop:'giftBox',toyPairs:'panda',bedtime:'moon',napTime:'napPillow',
  washFace:'facecloth',bubbleBath:'tub',duckPond:'duck',eggKitchen:'friedRice',
  passBall:'playBall',hideSeek:'woods',togetherBlocks:'blueBlock',shareToys:'friendBlue',brushTeeth:'toothbrush',
  skate:'skate',skateGame:'skate',sundae:'ice',iceBuy:'ice',sandCastle:'castle',slide:'slide',waterFlowers:'watering',
  wardrobe:'wardrobe',poetry:'poems',classPhoto:'camera',listenMusic:'vinyl',band:'redDrum',bell:'handbell',
  drum:'redDrum',xylophone:'xylophone',picnic:'hamper',parkLunch:'hamper',packLunch:'hamper',cook:'cooking',
  stretchNoodles:'noodles',serve:'dinner',table:'sticks',tomato:'tomato',greens:'cabbage',bun:'bun',lollipop:'lollipop',
  bear:'teddy',bunnyPlush:'bunny',pandaPlush:'panda',corn:'corn',fish:'goldfish',brickPattern:'bricks',findFlower:'blossom',
  fountain:'drop',meal:'noodles',fold:'dumpling',apple:'apple',pear:'pear',cherry:'cherry',breakfast:'sandwich',
  blocks:'blocks',read:'book',draw:'palette',clawGame:'claw',fruitBasket:'fruits',dumplings:'dumpling',
  fossil:'fossil',digFossil:'brush',jamToast:'jam',teaParty:'heart',washVeg:'washed',basketGame:'fruits',
  pigeons:'pigeon',doveSong:'dove',spotNest:'nest',gardenBugs:'bug',sandShells:'shell',paintGarden:'sunflower',
  forestSong:'bluebird',reefFind:'starfish',pinchBuns:'steamed',concert:'piano',artHunt:'brush',findBook:'book'
}
export const tourURL=(id:string)=>import.meta.env.BASE_URL+'tour/'+id+'.webp'
export const artForSymbol=(symbol:string)=>Object.hasOwn(symbols,symbol)?symbols[symbol]:undefined
export function activityImage(key:string,icon?:string){
  if(Object.hasOwn(icons,key))return icons[key]
  if(icon)return artForSymbol(icon)
}
export function cutout(name:string){
  return '<img alt="" draggable="false" loading="lazy" decoding="async" class="tour-art" src="'+tourURL(name)+'">'
}
