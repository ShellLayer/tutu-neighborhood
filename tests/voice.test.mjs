import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile, readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'

const dir=new URL('../public/voice/',import.meta.url)
const hash=data=>createHash('sha256').update(data).digest('hex')
test('each spoken cue has its current recording in the published Qwen voice bank',async()=>{
  const words=JSON.parse(await readFile(new URL('../src/words.json',import.meta.url),'utf8'))
  const catalog=JSON.parse(await readFile(new URL('catalog.json',dir),'utf8'))
  assert.equal(catalog.model,'Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice')
  assert.equal(catalog.speaker,'serena')
  const cues=Object.keys(words).sort()
  assert.deepEqual(Object.keys(catalog.clips).sort(),cues)
  const files=await readdir(dir)
  assert.deepEqual(files.filter(f=>f.endsWith('.mp3')).sort(),cues.map(c=>c+'.mp3').sort())
  await Promise.all(cues.map(async cue=>{
    const clip=catalog.clips[cue]
    assert.equal(hash(words[cue]),clip.textSha256,cue+' has a new script')
    const audio=await readFile(new URL(cue+'.mp3',dir))
    assert.equal(hash(audio),clip.audioSha256,cue+' has changed')
    assert.ok(clip.seconds>.35 && audio.length>2000,cue)
  }))
})

test('home turntable records are published as compressed MP3 files',async()=>{
  const musicDir=new URL('../public/music/',import.meta.url)
  const files=(await readdir(musicDir)).sort()
  assert.deepEqual(files,['morning.mp3','night.mp3','rain.mp3'])
  await Promise.all(files.map(async file=>{
    const audio=await readFile(new URL(file,musicDir))
    assert.ok(audio.length>30000 && audio.length<400000,file)
  }))
})
