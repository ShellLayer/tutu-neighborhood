import { defineConfig, loadEnv } from 'vite'
import { mapHandler } from './server/maps.mjs'

export default defineConfig(({mode})=>{
  const maps=mapHandler({...loadEnv(mode,process.cwd(),['AMAP_','PUBLIC_ORIGIN']),...process.env})
  function install(server) {
    server.middlewares.use((req,res,next)=>maps(req,res).then(handled=>{if(!handled)next()},next))
  }
  const local={host:'127.0.0.1',port:47321,strictPort:true}
  return {
    plugins:[{name:'tutu-maps',configureServer:install,configurePreviewServer:install}],
    server:local,preview:local,build:{chunkSizeWarningLimit:1500},
  }
})
