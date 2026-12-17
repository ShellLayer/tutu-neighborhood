export const walletPrices={
  tomato:2,greens:2,bun:4,fruitBasket:6,bunnyPlush:10,pandaPlush:10,bear:10,
  iceCream:5,lollipop:3,bakeryBread:4,clawPlay:2,busFare:2,
}

export function cartTotal(cart){
  if(!Array.isArray(cart)||!cart.length)return 0
  return cart.reduce((sum,item)=>sum+(walletPrices[item]??0),0)
}

export function canPay(balance,price){
  return Number.isInteger(balance)&&balance>=0&&Number.isInteger(price)&&price>=0&&balance>=price
}
