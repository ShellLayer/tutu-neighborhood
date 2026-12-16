import test from 'node:test'
import assert from 'node:assert/strict'
import {beginPlaytime,normalizePlaytime,tickPlaytime} from '../shared/playtime.mjs'

test('an unlimited play setting stays available without starting a timer',()=>{
  const state=normalizePlaytime({minutes:0})
  assert.deepEqual(tickPlaytime(state,1000),state)
  assert.deepEqual(beginPlaytime(state),state)
})

test('visible play time reaches a mandatory five-minute break and then starts fresh',()=>{
  let state=beginPlaytime(normalizePlaytime({minutes:15}),1000)
  state=tickPlaytime(state,900,901000)
  assert.equal(state.remaining,0)
  assert.equal(state.breakRemaining,300)
  assert.equal(state.startedAt,1000)
  state=tickPlaytime(state,299,1200000)
  assert.equal(state.breakRemaining,1)
  state=tickPlaytime(state,1,1201000)
  assert.equal(state.breakStartedAt,0)
  assert.equal(state.remaining,900)
  assert.equal(state.startedAt,1201000)
})

test('an unfinished break cannot be bypassed by reloading or changing its counter',()=>{
  const value={minutes:20,startedAt:1000,remaining:0,breakStartedAt:901000,breakRemaining:250}
  assert.deepEqual(normalizePlaytime(value,902000),value)
  assert.equal(normalizePlaytime({...value,breakRemaining:99999},902000).breakStartedAt,0)
  assert.equal(normalizePlaytime({...value,minutes:200},902000).minutes,0)
})
