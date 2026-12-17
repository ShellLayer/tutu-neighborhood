import test from 'node:test'
import assert from 'node:assert/strict'
import {canPay,cartTotal,walletPrices} from '../shared/wallet.mjs'

test('visible shop prices add up without hidden charges',()=>{
  assert.equal(cartTotal(['tomato','greens','bun']),8)
  assert.equal(cartTotal(['fruitBasket']),6)
  assert.equal(cartTotal([]),0)
  assert.equal(walletPrices.busFare,2)
})

test('payments never produce a negative balance or accept invalid prices',()=>{
  assert.equal(canPay(4,4),true)
  assert.equal(canPay(3,4),false)
  assert.equal(canPay(10,-1),false)
  assert.equal(canPay(-1,0),false)
  assert.equal(canPay(2.5,1),false)
})
