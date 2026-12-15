import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'src');
const MAX_LINES = 300;

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(SRC);
const lines = (p: string) => readFileSync(p, 'utf8').split('\n').length;

describe('工程结构', () => {
  it('源码全部是 TypeScript 与 CSS，没有手写 JS 文件', () => {
    for (const f of files) {
      expect(['.ts', '.css']).toContain(extname(f));
    }
    expect(files.some((f) => f.endsWith('main.ts'))).toBe(true);
  });

  it('每个源码文件都不超过 300 行（禁止巨石文件）', () => {
    const over = files
      .map((f) => ({ file: relative(ROOT, f), n: lines(f) }))
      .filter((x) => x.n > MAX_LINES);
    expect(over).toEqual([]);
  });

  it('样式按区块拆分，至少 15 个文件且都被 main.ts 引入', () => {
    const css = files.filter((f) => f.endsWith('.css'));
    expect(css.length).toBeGreaterThanOrEqual(15);
    const main = readFileSync(join(SRC, 'main.ts'), 'utf8');
    for (const f of css) {
      const rel = './' + relative(SRC, f).replace(/\\/g, '/');
      expect(main, rel + ' 未在 main.ts 引入').toContain(rel);
    }
  });

  it('逻辑层（src/lib）不直接操作 DOM 之外的浏览器存储键以外的状态也可测试', () => {
    const lib = files.filter((f) => f.includes(join('src', 'lib')));
    expect(lib.length).toBeGreaterThanOrEqual(6);
    for (const f of lib) {
      if (f.endsWith('dom.ts')) continue;
      expect(readFileSync(f, 'utf8')).not.toContain('querySelector');
    }
  });

  it('index.html 只有挂载点与模块入口，没有内联样式或脚本逻辑', () => {
    const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
    expect(html).toContain('<script type="module" src="/src/main.ts"></script>');
    expect(html).not.toContain('<style');
    expect(html).not.toMatch(/<script(?![^>]*type="module")/);
    expect(html).not.toContain('document.documentElement');
    expect(html).toContain('id="shelfWall"');
    expect(html).toContain('id="workDialog"');
    expect(lines(join(ROOT, 'index.html'))).toBeLessThanOrEqual(500);
  });

  it('package.json 无运行时依赖，脚本齐备', () => {
    const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    expect(pkg.dependencies).toBeUndefined();
    expect(Object.keys(pkg.scripts)).toEqual(expect.arrayContaining(['dev', 'build', 'typecheck', 'test']));
    expect(pkg.type).toBe('module');
  });
});
