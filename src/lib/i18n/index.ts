import { useCallback, useSyncExternalStore } from 'react';
import { LOCALES, type Locale } from './types';
import { zh, type MessageKey, type Messages } from './messages/zh';
import { en } from './messages/en';
import { fr } from './messages/fr';
import { es } from './messages/es';
import { it } from './messages/it';
import { de } from './messages/de';
import { ja } from './messages/ja';

export { LOCALES, type Locale, type LocaleMeta } from './types';
export type { MessageKey, Messages } from './messages/zh';

const CATALOGS: Record<Locale, Messages> = { zh, en, fr, es, it, de, ja };
const STORAGE_KEY = 'pelemele.locale.v1';

let currentLocale: Locale = 'zh';
const listeners = new Set<() => void>();

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && value in CATALOGS;
}

export function detectBrowserLocale(languages?: readonly string[]): Locale {
  const candidates =
    languages ??
    (typeof navigator !== 'undefined'
      ? navigator.languages?.length
        ? navigator.languages
        : [navigator.language]
      : []);

  for (const raw of candidates) {
    if (!raw) continue;
    const primary = raw.toLowerCase().split(/[-_]/)[0];
    if (isLocale(primary)) return primary;
  }
  return 'zh';
}

export function getLocale(): Locale {
  return currentLocale;
}

export function getBcp47(locale: Locale = currentLocale): string {
  return LOCALES.find((item) => item.id === locale)?.bcp47 ?? 'zh-CN';
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function applyLocaleToDom(locale: Locale): void {
  if (typeof document === 'undefined') return;
  document.documentElement.lang = getBcp47(locale);
  document.title = CATALOGS[locale]['brand.docTitle'];
}

export function setLocale(locale: Locale, options: { persist?: boolean } = {}): void {
  const persist = options.persist ?? true;
  if (persist && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, locale);
    } catch {
      // Ignore storage errors in private mode.
    }
  }
  const changed = currentLocale !== locale;
  currentLocale = locale;
  applyLocaleToDom(locale);
  if (changed) {
    for (const listener of listeners) listener();
  }
}

export function initLocale(): Locale {
  let resolved: Locale | null = null;
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isLocale(saved)) resolved = saved;
    } catch {
      // Ignore storage errors.
    }
  }
  const next = resolved ?? detectBrowserLocale();
  setLocale(next, { persist: false });
  return next;
}

export function getMessages(locale: Locale = currentLocale): Messages {
  return CATALOGS[locale];
}

export function t(
  key: MessageKey,
  params?: Record<string, string | number>,
  locale: Locale = currentLocale,
): string {
  let template = CATALOGS[locale][key] ?? CATALOGS.zh[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      template = template.replaceAll(`{${k}}`, String(v));
    }
  }
  return template;
}

export function useI18n() {
  const locale = useSyncExternalStore(subscribeLocale, getLocale, getLocale);
  const translate = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => t(key, params, locale),
    [locale],
  );
  return {
    locale,
    bcp47: getBcp47(locale),
    setLocale,
    t: translate,
  };
}
