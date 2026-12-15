import type {DatabaseSync} from 'node:sqlite';
export function snapshot(db:DatabaseSync,dir?:string,daily?:boolean):string|undefined;
