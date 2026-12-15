import {test,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {WORKS} from '../src/data/works';
import {scenes} from '../src/data/scenes';
import {promptFor} from '../src/data/prompts';

test('每本书都有独立的画面和说明',()=>{
  const hashes=new Set<string>();
  expect(Object.keys(scenes)).toHaveLength(WORKS.length);
  for(const work of WORKS){
    expect(scenes[work.id],work.zh).toBeTruthy();
    const data=readFileSync(new URL('../public/art/'+work.id+'.webp',import.meta.url));
    expect(data.subarray(8,12).toString()).toBe('WEBP');
    hashes.add(createHash('sha256').update(data).digest('hex'));
    expect(promptFor(work)).toBeTruthy();
  }
  expect(hashes.size).toEqual(WORKS.length);
});
