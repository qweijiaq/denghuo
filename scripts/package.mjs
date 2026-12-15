import {execFileSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
const files=['server/start.mjs','server/backup.mjs','server/lamps.mjs',
  'deploy/Dockerfile','deploy/compose.yaml','deploy/edge.yaml','deploy/runtime.example','deploy/Caddyfile.site'];
for(const item of readdirSync('dist',{recursive:true,withFileTypes:true})){
  if(item.isDirectory())continue;
  const path=join(item.parentPath,item.name);
  if(!item.isFile()||!/^dist\/(?:(?:art|thumb|books|share|assets)\/[\w-]+\.(?:css|js|webp|jpg|html)|index\.html|robots\.txt|sitemap\.xml|apple-touch-icon\.png)$/.test(path))
    throw Error('Unexpected file: '+path);
  files.push(path);
}
for(let n=1;n<=106;n++)for(const target of ['art/'+n+'.webp','thumb/'+n+'.webp','share/'+n+'.jpg','books/'+n+'.html'])
  if(!files.includes('dist/'+target))throw Error('Missing '+target);
const sha=createHash('sha256');
for(const path of files.sort())sha.update(path).update('\0').update(readFileSync(path));
const tag=sha.digest('hex').slice(0,16);
const name='denghuo-'+tag+'.tar.gz';
const file='release/'+name;
mkdirSync('release',{recursive:true});
execFileSync('tar',['-czf',file,...files],{env:{...process.env,COPYFILE_DISABLE:'1'}});
const hash=createHash('sha256').update(readFileSync(file)).digest('hex');
writeFileSync(file+'.sha256',hash+'  '+name+'\n');
writeFileSync('release/current',tag+'\n');
console.log(file,hash);
