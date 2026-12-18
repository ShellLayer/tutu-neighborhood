import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

test('the PWA manifest, icons and install metadata are published',async()=>{
  const manifest=JSON.parse(await readFile(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'))
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.icons.length,2)
  for(const icon of manifest.icons){
    const data=await readFile(new URL('../public/'+icon.src.replace('./',''),import.meta.url))
    assert.ok(data.length>1000,icon.src+' is missing')
  }
  const index=await readFile(new URL('../index.html',import.meta.url),'utf8')
  assert.match(index,/rel="manifest"/)
  assert.match(index,/rel="apple-touch-icon"/)
  assert.match(index,/viewport-fit=cover/)
})
