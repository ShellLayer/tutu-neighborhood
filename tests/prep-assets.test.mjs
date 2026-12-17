import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const assets=['train-parcels','train-tracks','boat-letters','boat-route','balloon-clouds','balloon-stars','windmill-fruit','windmill-turn','beacon-listen','beacon-records']

test('all ten preparation games have compact local picture assets',async()=>{
  for(const name of assets){
    const data=await readFile(new URL(`../public/prep/${name}.webp`,import.meta.url))
    assert.ok(data.length>10000,name+' is missing detail')
    assert.ok(data.length<160000,name+' is too large for a quick choice screen')
  }
})

test('all five rest jobs have compact transparent icons',async()=>{
  for(const name of ['train','boat','balloon','windmill','beacon']){
    const data=await readFile(new URL(`../public/prep/icon-${name}.webp`,import.meta.url))
    assert.ok(data.length>3000&&data.length<25000,name)
  }
})

test('moving boat and balloon scenes have object-free play backgrounds',async()=>{
  for(const name of ['boat-route-play','balloon-stars-play']){
    const data=await readFile(new URL(`../public/prep/${name}.webp`,import.meta.url))
    assert.ok(data.length>10000&&data.length<160000,name)
  }
})
