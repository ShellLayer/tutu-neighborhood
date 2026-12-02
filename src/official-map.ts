import { center, validPoint, type Point } from './state'

export const pickerUrl='https://amap.com/ssr/coordinate-picker'

export function coordinate(text:string):Point|null {
  let input=text.trim()
  if(/^https?:\/\//i.test(input)){
    try{
      const url=new URL(input)
      if(!/(^|\.)amap\.com$/i.test(url.hostname))return null
      const q=url.searchParams
      input=q.get('position') || q.get('location') || (q.has('lng')&&q.has('lat') ? q.get('lng')+','+q.get('lat') : '')
    }catch{return null}
  }
  if(!/^-?\d+(?:\.\d+)?\s*[,，]\s*-?\d+(?:\.\d+)?$/.test(input))return null
  const point=input.split(/[,，]/).map(Number)
  return validPoint(point,'amap') ? point : null
}

export function showOfficialMap(surface:HTMLElement,point:Point|null){
  const url=new URL('https://www.amap.com/ssr/embed/'+(point?'place':'view'))
  const [lng,lat]=point || center
  url.search=new URLSearchParams({lng:String(lng),lat:String(lat),zoom:'16',platform:'pc',src:'tutu-neighborhood'}).toString()
  let frame=surface.querySelector('iframe')
  if(!frame){
    frame=document.createElement('iframe');frame.title='高德地图入口预览';frame.className='official-map'
    frame.referrerPolicy='strict-origin-when-cross-origin';surface.replaceChildren(frame)
  }
  if(frame.src!==url.href)frame.src=url.href
}
