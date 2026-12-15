import {join} from 'node:path';
import {mkdirSync,renameSync,rmSync,readdirSync,chmodSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {dataDir} from './lamps.mjs';

export function snapshot(db,dir=process.env.BACKUP_DIR||join(dataDir(),'backups'),daily=false){
  mkdirSync(dir,{recursive:true,mode:0o700});
  const date=new Date().toISOString().slice(0,10);
  const file=join(dir,date+'.sqlite');
  if(daily&&readdirSync(dir).includes(date+'.sqlite'))return;
  const tmp=file+'.'+process.pid+'.tmp';
  try{
    db.prepare('VACUUM INTO ?').run(tmp);
    chmodSync(tmp,0o600);
    const copy=new DatabaseSync(tmp,{readOnly:true});
    try{
      if(copy.prepare('PRAGMA integrity_check').get().integrity_check!=='ok')throw Error('备份校验失败');
    }finally{copy.close()}
    renameSync(tmp,file);
    const names=readdirSync(dir).filter(s=>/^\d{4}-\d\d-\d\d\.sqlite$/.test(s)).sort();
    for(const name of names.slice(0,-30))rmSync(join(dir,name));
    return file;
  }finally{rmSync(tmp,{force:true})}
}
