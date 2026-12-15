import type { DatabaseSync } from 'node:sqlite';
import type { RequestListener } from 'node:http';
export function database(dir?:string): DatabaseSync;
export function lamps(db:DatabaseSync): RequestListener;
