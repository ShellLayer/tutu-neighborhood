import { readFile, rename, rm, writeFile } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'
import { readEntrances } from '../shared/entrances.mjs'

function privateAddress(address) {
  return address==='::1' || /^(?:127\.|10\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(address)
}
const ipv4 = value => (value||'').replace(/^::ffff:/,'')
export function householdAccess(host, localAddress, remoteAddress) {
  const local=ipv4(localAddress),remote=ipv4(remoteAddress)
  const loopback=remote==='::1'||remote.startsWith('127.')
  const validHost=host===local || (loopback && ['localhost','127.0.0.1','[::1]'].includes(host))
  return {read:privateAddress(remote)&&validHost,manage:validHost&&(loopback||remote===local)}
}

export function familyHandler(file) {
  return async (req,res)=>{
    const respond=(status,data)=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'})
      res.end(JSON.stringify(data))
    }
    if(!req.headers.host){respond(400,{error:'缺少主机地址。'});return}
    const address=new URL('http://'+req.headers.host)
    const access=householdAccess(address.hostname,req.socket.localAddress,req.socket.remoteAddress)
    const origin=req.headers.origin
    if (!access.read || req.headers['sec-fetch-site']==='cross-site' || (origin && origin!==address.origin)) {
      respond(403,{error:'请使用主机的局域网网址。'});return
    }
    try {
      if (req.method==='GET') {
        let preset=null
        try { preset=readEntrances(JSON.parse(await readFile(file,'utf8'))) }
        catch(error){ if(error.code!=='ENOENT')throw error }
        respond(200,{lan:true,manager:access.manage,preset});return
      }
      if (!['PUT','DELETE'].includes(req.method)){respond(405,{error:'操作不支持。'});return}
      if (!access.manage || origin!==address.origin){respond(403,{error:'请在主机上管理家庭入口。'});return}
      if (req.method==='DELETE'){await rm(file,{force:true});respond(200,{lan:true,manager:true,preset:null});return}
      if (req.headers['content-type']?.split(';')[0]!=='application/json'){respond(415,{error:'需要 JSON。'});return}
      const chunks=[]
      let bytes=0
      for await(const chunk of req){
        bytes+=chunk.length
        if(bytes>2048){respond(413,{error:'入口数据过长。'});return}
        chunks.push(chunk)
      }
      let preset=null
      try {preset=readEntrances(JSON.parse(Buffer.concat(chunks).toString()))}catch{}
      if(!preset){respond(400,{error:'请先确认五个有效入口。'});return}
      const temporary=file+'.'+randomUUID()+'.tmp'
      try{
        await writeFile(temporary,JSON.stringify(preset),{flag:'wx',mode:0o600})
        await rename(temporary,file)
      }finally{await rm(temporary,{force:true})}
      respond(200,{lan:true,manager:true,preset})
    }catch{respond(500,{error:'主机未能读写家庭入口。'})}
  }
}
