import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { interpolate, isRuiI18nKey, ruiDefaultMessages, translationKeys } from '@/i18n/messages';

describe('i18n/messages', () => {
  it('should list every key once, sorted, under the rui namespace', () => {
    const keys = translationKeys();

    expect(keys).toEqual(Object.keys(ruiDefaultMessages).toSorted());
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys.every(key => /^rui\.[a-z_]+\.[a-z_]+$/.test(key))).toBe(true);
  });

  it('should give every key a non-empty English default', () => {
    expect(Object.values(ruiDefaultMessages).every(text => text.trim().length > 0)).toBe(true);
  });

  it('should match the key table in the README', () => {
    const readme = readFileSync(path.join(import.meta.dirname, '../../README.md'), 'utf8');
    const documented = Object.fromEntries(Array.from(
      readme.matchAll(/^\| `(rui\.[\w.]+)` +\| ([^|]*[^| ]) +\|$/gm),
      ([, key, text]) => [key, text?.replaceAll('`', '')],
    ));

    expect(documented).toEqual(ruiDefaultMessages);
  });

  it('should tell library keys from other strings', () => {
    expect(isRuiI18nKey('rui.field.clear')).toBe(true);
    expect(isRuiI18nKey('rui.field.unknown')).toBe(false);
    expect(isRuiI18nKey('toString')).toBe(false);
  });

  it('should fill named parameters and leave unknown ones as written', () => {
    expect(interpolate('{name} exceeds {size}', { name: 'a.csv', size: 5 })).toBe('a.csv exceeds 5');
    expect(interpolate('Step {step}', {})).toBe('Step {step}');
    expect(interpolate('No parameters')).toBe('No parameters');
  });
});
