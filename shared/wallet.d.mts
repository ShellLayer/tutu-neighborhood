export const walletPrices:Readonly<Record<string,number>>
export function cartTotal(cart:readonly string[]):number
export function canPay(balance:number,price:number):boolean
