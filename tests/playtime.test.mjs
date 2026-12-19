import test from 'node:test'
import assert from 'node:assert/strict'
import {beginPlaytime,normalizePlaytime,refundPlaytime,settlePlaytime,tickPlaytime} from '../shared/playtime.mjs'

test('an unlimited play setting stays available without starting a timer',()=>{
  const state=normalizePlaytime({minutes:0})
  assert.deepEqual(tickPlaytime(state,1000),state)
  assert.deepEqual(beginPlaytime(state),state)
})

test('visible play time reaches a mandatory five-minute break and waits for the child',()=>{
  let state=beginPlaytime(normalizePlaytime({minutes:15}),1000)
  state=tickPlaytime(state,900,901000)
  assert.equal(state.remaining,0)
  assert.equal(state.breakRemaining,300)
  assert.equal(state.startedAt,1000)
  state=tickPlaytime(state,299,1200000)
  assert.equal(state.breakRemaining,1)
  state=tickPlaytime(state,1,1201000)
  assert.equal(state.breakRemaining,0)
  assert.equal(state.startedAt,1000)
  const next=beginPlaytime(state,1300000)
  assert.equal(next.startedAt,1300000)
  assert.equal(next.remaining,900)
  assert.equal(next.breakStartedAt,0)
})

test('a break runs on wall-clock time even while the page is hidden',()=>{
  let state={minutes:10,startedAt:1000,remaining:0,breakStartedAt:1000,breakRemaining:300}
  state=tickPlaytime(state,0,61000)
  assert.equal(state.breakRemaining,240)
})

test('an unfinished break cannot be bypassed by reloading or changing its counter',()=>{
  const value={minutes:20,startedAt:1000,remaining:0,breakStartedAt:901000,breakRemaining:250}
  const normalized=normalizePlaytime(value,902000)
  assert.equal(normalized.breakStartedAt,901000)
  assert.equal(normalized.breakRemaining,299)
  assert.equal(normalizePlaytime({...value,minutes:200},902000).minutes,0)
  const done=normalizePlaytime(value,1300000)
  assert.equal(done.breakRemaining,0)
  assert.equal(done.startedAt,1000)
})

test('five idle minutes are given back when the pause begins',()=>{
  let state=beginPlaytime(normalizePlaytime({minutes:15}),1000)
  state=tickPlaytime(state,120,121000)
  assert.equal(state.remaining,780)
  state=settlePlaytime(state,{refund:120,now:301000})
  assert.equal(state.remaining,900)
  assert.equal(state.breakStartedAt,0)
  assert.equal(refundPlaytime(state,120).remaining,900)
})

test('an idle refund never exceeds the configured session',()=>{
  let state=beginPlaytime(normalizePlaytime({minutes:15}),1000)
  state=tickPlaytime(state,30,31000)
  state=settlePlaytime(state,{refund:300,now:331000})
  assert.equal(state.remaining,900)
})

test('an idle refund is ignored during the mandatory break',()=>{
  let state={minutes:10,startedAt:1000,remaining:0,breakStartedAt:1000,breakRemaining:300}
  state=settlePlaytime(state,{refund:300,now:61000})
  assert.equal(state.breakRemaining,240)
  assert.equal(state.remaining,0)
})

test('idle refunds do nothing when no session is running',()=>{
  const state=normalizePlaytime({minutes:15})
  assert.deepEqual(settlePlaytime(state,{refund:300,now:1000}),state)
})

test('settlePlaytime still counts play time while the child is active',()=>{
  let state=beginPlaytime(normalizePlaytime({minutes:10}),1000)
  state=settlePlaytime(state,{seconds:30,now:31000})
  assert.equal(state.remaining,570)
})
