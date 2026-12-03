import assert from 'node:assert/strict'
import test from 'node:test'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {mkdtemp,readFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {householdAccess,familyHandler} from '../server/family-entrances.mjs'
import {familyFragment,parseFamilyFragment,readEntrances} from '../shared/entrances.mjs'

const preset={mode:'amap',points:[[113.63,34.751],[113.631,34.752],[113.632,34.753],[113.633,34.754],[113.634,34.755]]}

test('a family invite only carries five validated entrance points',()=>{
  const url=new URL('https://example.test/game/')
  url.hash=familyFragment({...preset,secret:'leave out',bag:{drawing:2}})
  assert.equal(url.search,'')
  assert.deepEqual(parseFamilyFragment(url.hash),preset)
  assert.ok(!url.hash.includes('leave'))
  assert.equal(parseFamilyFragment(url.hash+'/123,4'),null)
  assert.equal(parseFamilyFragment(url.hash.replace('113.63,34.751','999,99')),null)
  assert.equal(readEntrances({mode:'demo',points:[[0,0],[1,1]]}),null)
})
test('edited streets round-trip with family links and the LAN preset, legacy maps keep their original form',()=>{
  const demo={mode:'demo',points:[[195,180],[504,126],[760,234],[708,462],[332,427]]}
  assert.match(familyFragment(demo),/^#tutu-family=1\//)
  const edited={...demo,roads:{1:[223,160],7:[510,313]}}
  const link=familyFragment(edited)
  assert.deepEqual(parseFamilyFragment(link),edited)
  assert.deepEqual(readEntrances({...edited,life:{album:['private']}}),edited)
  assert.equal(parseFamilyFragment(link.replace('510,313','999,610')),null)
  assert.equal(parseFamilyFragment(link+';7,510,314'),null)
  assert.equal(readEntrances({...demo,roads:{0:[0,125]}}),null)
  assert.deepEqual(readEntrances({...preset,roads:edited.roads}),preset)
})
test('LAN guests can read, while only a browser on the host can manage',()=>{
  assert.deepEqual(householdAccess('192.168.1.10','192.168.1.10','192.168.1.12'),{read:true,manage:false})
  assert.deepEqual(householdAccess('localhost','127.0.0.1','127.0.0.1'),{read:true,manage:true})
  assert.deepEqual(householdAccess('foreign.example','127.0.0.1','127.0.0.1'),{read:false,manage:false})
  assert.equal(householdAccess('192.168.1.10','192.168.1.10','198.51.100.9').read,false)
})
test('an adjusted park shares together with the five family doors, with or without edited roads',()=>{
  const demo={mode:'demo',points:[[195,180],[504,126],[760,234],[708,462],[332,427]],outings:{ersha:[441.5,353],plaza:[900,211]}}
  for(const map of [demo,{...demo,roads:{7:[492,310]}}]){
    const link=familyFragment(map)
    assert.match(link,/^#tutu-family=3\//)
    assert.deepEqual(parseFamilyFragment(link),map)
    assert.equal(parseFamilyFragment(link+';ersha,20,30'),null)
    assert.equal(parseFamilyFragment(link.replace('900,211','1001,211')),null)
    assert.equal(parseFamilyFragment(link.replace('441.5','NaN')),null)
  }
  assert.equal(readEntrances({...preset,outings:demo.outings}),null)
})
test('sharing starts off, persists an explicit preset, and can be stopped',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'tutu-test-')),file=join(dir,'household.json')
  const server=createServer(familyHandler(file))
  server.listen(0,'127.0.0.1');await once(server,'listening')
  const origin='http://127.0.0.1:'+server.address().port,url=origin+'/api/family-entrances'
  const send=(value,source=origin)=>fetch(url,{method:'PUT',headers:{Origin:source,'Content-Type':'application/json'},body:JSON.stringify(value)})
  try{
    assert.equal((await (await fetch(url)).json()).preset,null)
    assert.equal((await send(preset,'https://unrelated.example')).status,403)
    assert.equal((await send({...preset,points:[]})).status,400)
    assert.equal((await send({...preset,life:{drawing:2}})).status,200)
    assert.deepEqual(JSON.parse(await readFile(file,'utf8')),preset)
    assert.deepEqual((await (await fetch(url)).json()).preset,preset)
    const block={mode:'demo',points:[[12,30],[400,250],[875,125],[610,500],[320,90]],roads:{7:[496,324]},outings:{bisha:[192,440]}}
    assert.equal((await send({...block,life:{drawings:['private']}})).status,200)
    assert.deepEqual((await (await fetch(url)).json()).preset,block)
    assert.deepEqual(JSON.parse(await readFile(file,'utf8')),block)
    assert.equal((await fetch(url,{method:'DELETE',headers:{Origin:origin}})).status,200)
    assert.equal((await (await fetch(url)).json()).preset,null)
  }finally{server.close();server.closeAllConnections();await rm(dir,{recursive:true,force:true})}
})
