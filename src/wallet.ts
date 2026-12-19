import {canPay} from '../shared/wallet.mjs'
import {loadFatBunny,saveFatBunny} from './fat-bunny-store'
import { shopArt } from './shop-art'

export {cartTotal,walletPrices} from '../shared/wallet.mjs'

export function walletBalance(){return loadFatBunny().coins}

function announce(balance:number){
  window.dispatchEvent(new CustomEvent('tutu:wallet-change',{detail:{balance}}))
}

export function spendCoins(price:number,reason:string){
  const state=loadFatBunny()
  if(!canPay(state.coins,price))return {ok:false,balance:state.coins,missing:Math.max(0,price-state.coins)}
  state.coins-=price
  saveFatBunny(state)
  announce(state.coins)
  return {ok:true,balance:state.coins,missing:0,reason}
}

export function refundCoins(price:number){
  const state=loadFatBunny()
  state.coins+=price
  saveFatBunny(state)
  announce(state.coins)
}

export function walletNotice(price:number){
  const balance=walletBalance()
  return balance>=price?'':`金币不够啦：需要 ${price} 🪙，现在有 ${balance} 🪙。`
}

export function earnCoinsButton(){
  return '<button type="button" class="wallet-earn" data-action="business" aria-label="去休息打工挣金币">'+shopArt('leaf','wallet-leaf')+' 去休息打工挣金币</button>'
}
