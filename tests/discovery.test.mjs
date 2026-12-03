import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'vite'

test('every pictured destination and room advertises real activities backed by Mandarin audio',async()=>{
  const server=await createServer({server:{middlewareMode:true},appType:'custom',logLevel:'error'})
  try{
    const {interiors}=await server.ssrLoadModule('/src/indoors.ts')
    const {postcards,visitCue,roomPreview,activityPreview}=await server.ssrLoadModule('/src/discovery.ts')
    const {clips}=JSON.parse(await readFile(new URL('../public/voice/catalog.json',import.meta.url),'utf8'))
    assert.deepEqual(Object.keys(postcards).sort(),Object.keys(interiors).sort())
    for(const [place,rooms] of Object.entries(interiors)){
      const card=postcards[place],games=rooms.flatMap(room=>room.choices.map(c=>c.key))
      assert.ok(rooms[card.room],place)
      assert.equal(new Set(card.activities).size,2,place)
      assert.ok(card.activities.every(key=>games.includes(key)),place)
      assert.ok(clips[visitCue(place)],place)
      for(const [i,room] of rooms.entries()){
        const preview=await readFile(new URL('../public/rooms/previews/'+place+'-'+i+'.webp',import.meta.url))
        assert.equal(preview.toString('ascii',8,12),'WEBP')
        assert.equal(roomPreview(place,i),'room-'+place+i);assert.ok(clips[roomPreview(place,i)])
        for(const choice of room.choices){
          const name=activityPreview(choice.key,place)
          assert.notEqual(name,'pickPicture',choice.key);assert.ok(clips[name],choice.key)
        }
      }
    }
  }finally{await server.close()}
})
