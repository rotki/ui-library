import { inject, type InjectionKey, type MaybeRefOrGetter, toValue } from 'vue';
import { interpolate, ruiDefaultMessages, type RuiI18nKey, type RuiI18nKeyParams } from '@/i18n/messages';
import { isDevelopment } from '@/utils/development';

/** The named parameters a translation interpolates. */
export type RuiI18nParams = Record<string, unknown>;

export interface RuiI18nProvider {
  t: (key: string, params?: RuiI18nParams) => string;
  te: (key: string) => boolean;
  /** The active locale: a ref in vue-i18n's composition mode, a string in legacy mode. */
  locale?: MaybeRefOrGetter<string>;
}

export const RUI_I18N_INJECTION_KEY: InjectionKey<RuiI18nProvider> = Symbol('rui:i18n');

/** A key whose text has no parameters takes none; one with parameters requires them all. */
type ParamArgs<Key extends RuiI18nKey> = [keyof RuiI18nKeyParams<Key>] extends [never]
  ? []
  : [params: RuiI18nKeyParams<Key>];

export interface RuiI18n {
  t: <Key extends RuiI18nKey>(key: Key, ...params: ParamArgs<Key>) => string;
}

const warnedKeys = new Set<string>();

function warnMissing(key: RuiI18nKey, locale: string | undefined): void {
  const warnedKey = `${locale ?? ''}:${key}`;
  if (warnedKeys.has(warnedKey) || !isDevelopment())
    return;
  warnedKeys.add(warnedKey);
  const where = locale ? `locale "${locale}"` : 'active locale';
  console.warn(`[@rotki/ui-library] The i18n plugin has no translation for "${key}" in the ${where}; showing the English default "${ruiDefaultMessages[key]}".`);
}

/**
 * Forgets which keys were warned about in which locale, so a test can see a warning again.
 */
export function resetRuiI18nWarnings(): void {
  warnedKeys.clear();
}

/**
 * Translates the library's texts through the app's i18n, as `createRuiI8nPlugin` provides it.
 * A key the app has no translation for, or every key when the app installed no plugin, shows its
 * English default from `ruiDefaultMessages`.
 *
 * @returns the translate function
 */
export function useRuiI18n(): RuiI18n {
  const provider = inject(RUI_I18N_INJECTION_KEY, undefined);

  function t<Key extends RuiI18nKey>(key: Key, ...[params]: ParamArgs<Key>): string {
    if (provider?.te(key))
      return provider.t(key, params);
    if (provider)
      warnMissing(key, toValue(provider.locale));
    return interpolate(ruiDefaultMessages[key], params);
  }

  return { t };
}
