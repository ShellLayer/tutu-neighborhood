import assert from 'node:assert/strict'
import test from 'node:test'
import { mergeProgress } from '../shared/merge-progress.mjs'

const baseline={life:{bag:{drawing:0},drawings:[],diary:[],papers:[],photos:[],album:[],board:null}}
const paint=n=>[{brush:'star',color:n,points:[5]}]
test('two tabs can pack even identical drawings without losing either copy',()=>{
  const edit=structuredClone(baseline)
  edit.life.bag.drawing++;edit.life.drawings.push(paint(2))
  const result=mergeProgress(baseline,edit,structuredClone(edit))
  assert.equal(result.life.bag.drawing,2);assert.equal(result.life.drawings.length,2)
})
test('corner changes merge on old saves and independent edits survive resetting one corner',()=>{
  const made={...baseline,demoRoads:{7:[481,301]}},other={...baseline,demoRoads:{3:[760,130]}}
  assert.deepEqual(mergeProgress(baseline,made,other).demoRoads,{3:[760,130],7:[481,301]})
  const both={...baseline,demoRoads:{...made.demoRoads,...other.demoRoads}}
  assert.deepEqual(mergeProgress(made,{...made,demoRoads:{}},both).demoRoads,other.demoRoads)
})
test('removing the same gift twice rejects the entire second transfer',()=>{
  const initial=structuredClone(baseline);initial.life.photos=['photo']
  const sent=structuredClone(initial);sent.life.photos=[];sent.life.album.push({kind:'photo',art:'photo'})
  assert.throws(()=>mergeProgress(initial,sent,sent))
  assert.deepEqual(sent.life.album,[{kind:'photo',art:'photo'}])
})
test('parallel draft continuations preserve both papers and independent board cells',()=>{
  const old=structuredClone(baseline)
  old.life.papers=[{id:'original',marks:paint(1)}]
  const a=structuredClone(old),b=structuredClone(old)
  a.life.papers=[{id:'child-a',marks:paint(2)}];b.life.papers=[{id:'child-b',marks:paint(3)}]
  a.life.board=['arch',''];b.life.board=['','roof']
  const merged=mergeProgress(old,a,b)
  assert.deepEqual(merged.life.board,['arch','roof'])
  assert.deepEqual(merged.life.papers.map(p=>p.id).sort(),['child-a','child-b'])
})

test('two cooks cannot spend the last vegetable twice or serve the same pot twice',()=>{
  const start={life:{bag:{tomato:1},kitchens:{home:{tomato:0},grand:{tomato:0}},crafts:[]}}
  const home=structuredClone(start),grand=structuredClone(start)
  home.life.bag.tomato--;home.life.kitchens.home.tomato++
  grand.life.bag.tomato--;grand.life.kitchens.grand.tomato++
  assert.throws(()=>mergeProgress(start,grand,home))
  assert.equal(home.life.kitchens.grand.tomato,0)
  const served=structuredClone(home)
  served.life.kitchens.home.tomato--
  assert.throws(()=>mergeProgress(home,served,served))
  const art=structuredClone(home)
  art.life.crafts.push({id:'a',game:'stampPrint',picks:[2,1,0]})
  assert.deepEqual(mergeProgress(home,served,art).life,{...served.life,crafts:art.life.crafts})
})

test('parallel picnic boxes and dessert choices stay paired with inventory and can only be eaten once',()=>{
  const life={bag:{lunchbox:0,sundae:0,lollipop:0},lunches:[],iceCreams:[],candies:[]}
  const plain={life},a=structuredClone(plain),b=structuredClone(plain)
  for(const edit of [a,b])edit.life.bag={lunchbox:1,sundae:1,lollipop:1}
  a.life.lunches.push({bread:'roll',drink:'water',fruit:'orange'})
  b.life.lunches.push({bread:'braid',drink:'milk',fruit:'berry'})
  a.life.iceCreams.push({base:'cup',scoops:['chocoScoop']});b.life.iceCreams.push({base:'cone',scoops:['pinkScoop']})
  a.life.candies.push({flavor:'orangePop',ribbon:0});b.life.candies.push({flavor:'greenPop',ribbon:2})
  const merged=mergeProgress(plain,b,a)
  assert.deepEqual(merged.life.bag,{lunchbox:2,sundae:2,lollipop:2})
  for(const list of ['lunches','iceCreams','candies'])assert.deepEqual(merged.life[list],[...a.life[list],...b.life[list]])
  const ate=structuredClone(merged);ate.life.bag.lunchbox--;ate.life.lunches.splice(1,1)
  assert.throws(()=>mergeProgress(merged,ate,ate))
  assert.deepEqual(ate.life.lunches,a.life.lunches)
})

test('school trips and clinic cards merge independently without mixing two handoffs',()=>{
  const before={life:{schoolTrip:null,clinic:null}}
  const school=structuredClone(before),clinic=structuredClone(before),other=structuredClone(before)
  school.life.schoolTrip={stage:'outbound',adult:'mother',transport:'walk',story:'ball',badge:2}
  other.life.schoolTrip={stage:'outbound',adult:'father',transport:'bus',story:'band',badge:1}
  clinic.life.clinic={stage:'waiting',patient:'bear',reason:'paw',badge:1}
  assert.deepEqual(mergeProgress(before,school,clinic).life,{...school.life,clinic:clinic.life.clinic})
  assert.throws(()=>mergeProgress(before,other,school))
  assert.throws(()=>mergeProgress(before,clinic,clinic))
})
