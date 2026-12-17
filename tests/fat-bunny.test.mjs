import test from 'node:test'
import assert from 'node:assert/strict'
import {fatBunnyStaff,fatBunnyTools,normalizeFatBunnyState} from '../shared/fat-bunny.mjs'

const base={coins:15,totalEarned:15,restCount:0,restMinutes:0,tools:Object.fromEntries(fatBunnyTools.map(id=>[id,false])),staff:Object.fromEntries(fatBunnyStaff.map(id=>[id,false])),games:[],cakes:[],books:[],toys:[],skateServed:0,activeShift:null}
const jobs=new Set(['train','boat','balloon','windmill','beacon'])

test('a damaged economy save falls back to its safe starter state',()=>{
  assert.deepEqual(normalizeFatBunnyState(null,base,jobs),base)
  assert.deepEqual(normalizeFatBunnyState({tools:'invalid',coins:-20,activeShift:{reward:Infinity}},base,jobs),{...base,coins:0})
})

test('shop flags and creations are accepted only with the expected shape',()=>{
  const item={id:'book-1',title:'《星星》',icon:'🌟',color:'#aaa',price:8,when:123,kind:'bought'}
  const result=normalizeFatBunnyState({coins:40,tools:{oven:true,computer:'yes'},staff:{bearChef:true},books:[item,null,{...item,when:NaN}],games:Array(30).fill(item)},base,jobs)
  assert.equal(result.tools.oven,true)
  assert.equal(result.tools.computer,false)
  assert.equal(result.staff.bearChef,true)
  assert.deepEqual(result.books,[item])
  assert.equal(result.games.length,24)
})

test('only known, bounded shifts survive a reload',()=>{
  const shift={jobId:'train',jobName:'小火车送包裹',jobIcon:'🚂',startedAt:Date.now()-1000,durationSec:60,reward:14,minutes:1}
  assert.deepEqual(normalizeFatBunnyState({activeShift:shift},base,jobs).activeShift,shift)
  assert.equal(normalizeFatBunnyState({activeShift:{...shift,jobId:'unknown'}},base,jobs).activeShift,null)
  assert.equal(normalizeFatBunnyState({activeShift:{...shift,durationSec:99999}},base,jobs).activeShift,null)
  assert.equal(normalizeFatBunnyState({activeShift:{...shift,reward:-14}},base,jobs).activeShift,null)
})

test('a chosen life-break activity survives reload and invalid values are ignored',()=>{
  const shift={jobId:'boat',jobName:'小帆船河边送信',jobIcon:'⛵',startedAt:Date.now()-1000,durationSec:180,reward:16,minutes:3,breakId:'water'}
  assert.equal(normalizeFatBunnyState({activeShift:shift},base,jobs).activeShift.breakId,'water')
  assert.equal('breakId' in normalizeFatBunnyState({activeShift:{...shift,breakId:'unknown'}},base,jobs).activeShift,false)
})
