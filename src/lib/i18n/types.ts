export type Locale = 'zh' | 'en' | 'fr' | 'es' | 'it' | 'de' | 'ja';

export interface LocaleMeta {
  id: Locale;
  nativeName: string;
  bcp47: string;
}

export const LOCALES: LocaleMeta[] = [
  { id: 'zh', nativeName: '中文', bcp47: 'zh-CN' },
  { id: 'en', nativeName: 'English', bcp47: 'en-US' },
  { id: 'fr', nativeName: 'Français', bcp47: 'fr-FR' },
  { id: 'es', nativeName: 'Español', bcp47: 'es-ES' },
  { id: 'it', nativeName: 'Italiano', bcp47: 'it-IT' },
  { id: 'de', nativeName: 'Deutsch', bcp47: 'de-DE' },
  { id: 'ja', nativeName: '日本語', bcp47: 'ja-JP' },
];
