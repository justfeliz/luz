import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import config from '../../vercel.json';

describe('Vercel image delivery', () => {
  it('forwards every project asset path without changing the asset identity', () => {
    const rule = config.rewrites.find(item => item.source === '/__l5e/assets-v1/:path*');
    expect(rule).toBeDefined();
    if (!rule) throw new Error('Missing Vercel asset rewrite');
    const folder = resolve(process.cwd(), 'src/assets');
    const pointers = readdirSync(folder).filter(name => name.endsWith('.asset.json'));
    expect(pointers.length).toBeGreaterThan(0);
    for (const name of pointers) {
      const pointer = JSON.parse(readFileSync(resolve(folder, name), 'utf8')) as { url: string };
      expect(pointer.url.startsWith('/__l5e/assets-v1/')).toBe(true);
      const path = pointer.url.slice('/__l5e/assets-v1/'.length);
      const target = new URL(rule.destination.replace(':path*', path));
      expect(target.origin).toBe('https://dingobel.lovable.app');
      expect(target.pathname).toBe(pointer.url);
    }
  });

  it('does not intercept checkout, admin or payment endpoints', () => {
    expect(config.rewrites.map(rule => rule.source)).toEqual(['/__l5e/assets-v1/:path*']);
  });
});