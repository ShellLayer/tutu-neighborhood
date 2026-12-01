const ellipse = (x:number,y:number,rx:number,ry:number,fill:string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`
const path = (d:string,fill:string,pen=2) => `<path d="${d}" fill="${fill}" stroke-width="${pen}"/>`
const line = (d:string,stroke:string,pen=2) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${pen}"/>`
const wood='#edc991', cream='#ffedc9'
const cube=path('M9 11h46v43H9Z','#e5b860')+path('M9 11l7-5h45l-6 5Z','#f5d488')+path('m55 11 6-5v40l-6 8Z','#c99c52')+line('M16 19v16','#f8da94',3)
const arch=path('M7 53V16q0-7 8-7h37q6 0 6 7v37H42V39q-10-19-19 0v14Z','#88bbac')+line('M13 18h36','#bbd9c8',3)
const roof=path('m3 50 27-38q3-4 7 0l25 38Z','#dc9075')+line('m12 45 19-26','#f5b69a',3)
const dome=path('M4 50a28 32 0 0 1 56 0Z','#91b8d1')+line('M12 43q2-13 12-20','#d2e1e6',3)
const drum=ellipse(32,46,23,9,'#bd8267')+path('M9 23h46v23q-20 13-46 0Z','#dc8d83')+line('m11 27 8 17 7-14 7 16 8-17 7 14 5-16','#f9db95',2.6)+ellipse(32,23,24,10,cream)+line('m13 5 21 16m18-16L32 18','#926a50',4)
const bell=path('M12 45q8-6 8-18 0-12 11-15V8q2-4 5-1v6q12 3 12 17 0 9 7 15-18 10-43 0Z','#e8b24f')+ellipse(34,48,6,6,'#c58b59')+path('M11 44q22 6 44-1l1 4q-21 9-46 1Z','#f1cb77')+line('M26 27q0-7 5-9','#ffe9a6',3)
const xy=path('m5 38 45-20 9 16-46 21Z','#b58b6c')+['#d99588','#e8b871','#96b599','#80b2bf'].map((c,i)=>path(`m${6+i*11} ${32-i*4} 8-3 9 ${22-i*2}-8 3Z`,c)).join('')+line('m16 12 31 7','#927054',3)+ellipse(14,12,4,4,'#9cbab2')
const dumpling=path('M5 44q4-14 11-20l6-1 5-6 7 1 6-2 6 6 6 1q7 9 9 21-25 16-56 0Z',cream)+line('m17 26 6 9m4-15 3 11m7-12 1 11m7-6-1 10','#ccaa81',2)+line('M10 43q20 10 45-1','#edd3a7',3)
const steamer=ellipse(32,43,26,11,'#a87e54')+path('M6 31h52v13q-24 14-52 1Z','#d6ac76')+ellipse(32,31,26,10,wood)+path('m10 30 14-10q7-5 16 0l14 10q-20 7-44 0Z','#e9c88e')+line('M26 18q5-8 12 0','#a27c54',3)+line('M22 12q-4-4 0-8m20 9q4-6 0-9','#91b3a5',2.4)
const cone=path('m13 23 38-1-17 38q-2 3-4 0Z','#e8b578')+line('m18 28 18 21m-15-27 21 20m4-15-20 19m6-22-10 11','#c48e5a',1.6)
const scoop=(color:string)=>path('M4 44q1-10 6-14 0-16 15-21 18-6 29 10 6 7 5 15 7 9-3 12-6 2-11-3-8 7-16 1-10 8-16 1-7 4-9-1Z',color)+line('M15 25q4-11 15-12','#fff1df',3)
const berry=path('M10 24q5-11 20-7 14-5 22 4 6 12-14 32-8 8-18-4-14-15-10-25Z','#e88780')+path('m22 21-6-9 12 3 5-9 3 9 12-3-6 9-8-3-6 5Z','#89ad80')+line('m19 30 1 3m10-5 1 3m11-2-1 3m-15 6 2 3m7-2-1 3','#ffe2ab',2.2)
const apple=path('M32 19q-15-9-23 3-9 14 6 31 6 7 16 2 9 6 17-1 14-14 9-29-6-15-25-6Z','#dc8173')+path('M32 18Q31 5 46 6q0 10-14 12Z','#8bab75')+line('m31 18-2-10','#896951',3)+line('M14 32q0-6 5-9','#ffd6b0',3)
const pear=path('M27 17q3-8 10-1 2 12 13 23 11 20-12 21-26 3-28-11-2-9 10-19 5-6 7-13Z','#bec77d')+path('M33 14q5-12 16-9-5 10-16 9Z','#83a278')+line('m32 15-1-9','#896951',3)+line('M16 45q0-6 4-9','#e9e7a8',3)
const orange=ellipse(32,37,24,22,'#e9aa5c')+path('M29 16q5-12 17-10-3 10-17 10Z','#85ae80')+line('M15 33q1-6 6-8','#ffdaa0',3)+line('m46 41 1 1m-6 7h1','#d18e53',2)
const corn=path('M19 43q-8-19 8-31 12-9 17 3 5 11-7 29Z','#efc569')+line('m23 21 14 8m-17-1 14 8m-8-20-5 13m14-16-9 19','#dba050',2)+path('M31 53Q13 51 8 31q11 1 19 11 3-20 24-24-2 21-20 35Z','#8db184')
const cherry=ellipse(21,43,9,10,'#d88180')+ellipse(44,45,10,11,'#d77372')+line('M21 35q13-12 14-26m9 26q3-18-9-26','#799169',2.5)+path('M36 11q8-9 17-5-5 9-17 5Z','#97b784')
const shrink=(picture:string,x:number,y:number,scale:number)=>`<g transform="translate(${x} ${y}) scale(${scale})">${picture}</g>`
const basket=path('m6 31 51-1-7 24q-18 7-36 0Z','#deb17e')+line('m15 40 33-1m-28 9 24-1','#b8875c',2)
const sweet=line('m32 35-6 23','#957455',5)+line('m32 35-6 23','#fff3d6',2.7)+ellipse(35,23,18,18,'#ed97a1')+line('M36 23q1-5-3-4-6 2-2 8 8 9 15-1 6-10-4-16','#fff1cc',3.3)
const plush=(panda:boolean)=>{
  const fur=panda?'#fbefdb':'#f2c49c', trim=panda?'#665e61':'#e8a39a'
  const ears=panda?ellipse(18,15,7,7,trim)+ellipse(47,15,7,7,trim):
    ellipse(23,12,5,11,fur)+ellipse(40,12,5,11,fur)+line('m23 7v9m17-9v9',trim,2)
  return ears+ellipse(32,44,14,13,fur)+ellipse(17,44,6,8,trim)+ellipse(47,44,6,8,trim)+ellipse(22,55,8,5,trim)+ellipse(42,55,8,5,trim)+ellipse(32,26,20,16,fur)+
    (panda?ellipse(23,25,5,5,trim)+ellipse(41,25,5,5,trim):'')+ellipse(24,25,1.4,1.6,panda?'#fff4dd':'#664f43')+ellipse(40,25,1.4,1.6,panda?'#fff4dd':'#664f43')+
    path('m29 29 6 0-3 4Z','#835e54')+line('M32 32q-3 3-5 0m5 0q3 3 5 0','#805f52',1.4)+path('m23 40 9 2 8-2-1 7-7-3-8 3Z','#83b8a6')
}
const clawMachine=path('M8 6h48v48H8Z','#df97a2')+path('M12 11h40v29H12Z','#c6e4df')+line('M32 11v8m0 0-7 6 4 4m3-10 7 6-4 4','#876e67',2.1)+shrink(plush(false),14,23,.34)+shrink(sweet,34,23,.34)+path('M6 42h52l-3 12H9Z','#eeb5a2')+ellipse(43,47,4,2.2,'#a1c9ab')+path('M18 51h15v5H18Z','#9a7770')
const gate=path('m9 53 1-34q21-18 44 0v34h-5V22q-18-13-34 0v31Z','#85b8aa')+path('m21 17 5-6 5 6 5-6 6 6','#e5bd74')+line('M7 54h11m28 0h12','#95775c',3)+ellipse(32,38,8,8,'#f5d47a')
export const playInk:Record<string,string>={
  lollipop:sweet, bunnyPlush:plush(false), pandaPlush:plush(true), clawGame:clawMachine, skateGame:gate,
  cube,arch,roof,dome,drum,bell,xylophone:xy,corn,fold:dumpling,steam:steamer,apple,pear,orange,berry,cherry,
  berryScoop:scoop('#eca4aa'),vanillaScoop:scoop('#f0d793'),mintScoop:scoop('#a2ccad'),wafer:cone,
  blocks:shrink(cube,3,31,.51)+shrink(arch,25,31,.55)+shrink(roof,14,7,.62),
  band:shrink(drum,0,10,.83)+shrink(bell,34,20,.5),
  dumplings:ellipse(32,45,29,11,'#a1c3b4')+shrink(dumpling,7,9,.62)+shrink(dumpling,25,21,.57),
  sundae:cone+shrink(scoop('#a6c7ab'),8,7,.75)+shrink(scoop('#e8a0a5'),10,-4,.68)+shrink(cherry,26,-2,.32),
  fruitBasket:shrink(pear,2,5,.65)+shrink(orange,30,10,.53)+shrink(apple,12,9,.62)+basket,
}
