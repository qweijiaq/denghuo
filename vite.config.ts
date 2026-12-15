import { defineConfig } from 'vitest/config';

import { database, lamps } from './server/lamps.mjs';
import type { ViteDevServer, PreviewServer } from 'vite';
function attach(server:ViteDevServer|PreviewServer){
  const db=database();
  const api=lamps(db);
  server.middlewares.use((req,res,next)=>{
    if(req.url?.startsWith('/api/'))api(req,res);
    else next();
  });
  server.httpServer?.once('close',()=>db.close());
}

export default defineConfig({
  plugins:[{name:'lights',configureServer:attach,configurePreviewServer:attach}],
  base: './',
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsDir: 'assets',
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
