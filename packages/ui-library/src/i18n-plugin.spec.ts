import { set } from '@vueuse/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp, ref } from 'vue';
import { resetRuiI18nWarnings, useRuiI18n } from '@/composables/use-rui-i18n';
import { createRuiI8nPlugin, type RuiI18nInstance } from '@/index';

function createI18n(messages: Record<string, string>): RuiI18nInstance {
  return {
    global: {
      t: (key: string, params?: Record<string, unknown>): string =>
        (messages[key] ?? key).replace(/\{(\w+)\}/g, (_, name: string) => String(params?.[name] ?? '')),
      te: (key: string): boolean => key in messages,
    },
  };
}

describe('createRuiI8nPlugin', () => {
  beforeEach(() => {
    resetRuiI18nWarnings();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it('should provide the instance translations to the library', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = createApp({});
    app.use(createRuiI8nPlugin(createI18n({ 'rui.file_upload.remove': 'Entferne {name}' })));

    const { t } = app.runWithContext(() => useRuiI18n());

    expect(t('rui.file_upload.remove', { name: 'a.csv' })).toBe('Entferne a.csv');
    expect(t('rui.file_upload.too_large', { name: 'a.csv', size: '5 B' })).toBe('a.csv exceeds the maximum size of 5 B');
  });

  it('should warn once per key the app has no translation for', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = createApp({});
    app.use(createRuiI8nPlugin(createI18n({ 'rui.chip.remove': 'Entfernen' })));

    const { t } = app.runWithContext(() => useRuiI18n());

    t('rui.chip.remove');
    t('rui.field.clear');
    t('rui.field.clear');
    t('rui.select.label');

    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenNthCalledWith(1, expect.stringContaining('"rui.field.clear"'));
    expect(warn).toHaveBeenNthCalledWith(2, expect.stringContaining('"rui.select.label"'));
  });

  it('should warn again for a key the next locale lacks too', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const locale = ref<string>('de');
    const app = createApp({});
    app.use(createRuiI8nPlugin({ global: { ...createI18n({}).global, locale } }));

    const { t } = app.runWithContext(() => useRuiI18n());

    t('rui.field.clear');
    set(locale, 'fr');
    t('rui.field.clear');
    t('rui.field.clear');

    expect(warn).toHaveBeenCalledTimes(2);
    expect(warn).toHaveBeenNthCalledWith(1, expect.stringContaining('locale "de"'));
    expect(warn).toHaveBeenNthCalledWith(2, expect.stringContaining('locale "fr"'));
  });

  it('should not warn in a production build', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = createApp({});
    app.use(createRuiI8nPlugin(createI18n({})));

    const { t } = app.runWithContext(() => useRuiI18n());

    expect(t('rui.field.clear')).toBe('Clear');
    expect(warn).not.toHaveBeenCalled();
  });

  it('should reject an instance without the translation functions', () => {
    // @ts-expect-error a JavaScript caller can pass anything
    expect(() => createRuiI8nPlugin(undefined)).toThrow('i18nInstance must be an object');
    // @ts-expect-error a JavaScript caller can pass anything
    expect(() => createRuiI8nPlugin({})).toThrow('i18nInstance must have a global property');
    // @ts-expect-error a JavaScript caller can pass anything
    expect(() => createRuiI8nPlugin({ global: { te: () => true } })).toThrow('i18nInstance.global.t must be a function');
    // @ts-expect-error a JavaScript caller can pass anything
    expect(() => createRuiI8nPlugin({ global: { t: () => '' } })).toThrow('i18nInstance.global.te must be a function');
  });
});

describe('useRuiI18n without the plugin', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should show the English defaults with their parameters, without warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const app = createApp({});

    const { t } = app.runWithContext(() => useRuiI18n());

    expect(t('rui.select.no_data')).toBe('No data available');
    expect(t('rui.table_pagination.of_total', { total: '1,234' })).toBe('of 1,234');
    expect(warn).not.toHaveBeenCalled();
  });
});
