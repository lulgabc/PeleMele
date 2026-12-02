import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import {
  formatDuration,
  formatEventWhen,
  formatMonthDay,
  formatMonthYear,
  formatWeekRange,
  greeting,
} from '../lib/dates';
import { detectBrowserLocale, getMessages, LOCALES, setLocale } from '../lib/i18n';
import { createSeedState } from '../lib/seed';
import type { FamilyEvent } from '../lib/types';
import { FamilyProvider } from '../state/FamilyContext';
import { UIProvider } from '../state/UIContext';

describe('i18n catalogs & detection', () => {
  afterEach(() => {
    cleanup();
    setLocale('zh', { persist: false });
    window.localStorage.clear();
  });

  it('has identical keys and non-empty strings across all 7 languages', () => {
    const baseKeys = Object.keys(getMessages('zh')).sort();
    expect(LOCALES).toHaveLength(7);
    for (const item of LOCALES) {
      const catalog = getMessages(item.id);
      expect(Object.keys(catalog).sort()).toEqual(baseKeys);
      for (const key of baseKeys) {
        expect(catalog[key as keyof typeof catalog].trim().length).toBeGreaterThan(0);
      }
    }
  });

  it('detects browser locales with region subtags and falls back to zh', () => {
    expect(detectBrowserLocale(['en-GB', 'fr-FR'])).toBe('en');
    expect(detectBrowserLocale(['fr-CA'])).toBe('fr');
    expect(detectBrowserLocale(['es-MX'])).toBe('es');
    expect(detectBrowserLocale(['it-IT'])).toBe('it');
    expect(detectBrowserLocale(['de-AT'])).toBe('de');
    expect(detectBrowserLocale(['ja-JP'])).toBe('ja');
    expect(detectBrowserLocale(['zh-TW'])).toBe('zh');
    expect(detectBrowserLocale(['ko-KR', 'pt-BR'])).toBe('zh');
    expect(detectBrowserLocale([])).toBe('zh');
  });

  it('formats dates and durations cleanly in each locale', () => {
    const sampleDate = new Date(2026, 10, 19, 9, 30);
    const sampleEvent: FamilyEvent = {
      id: 'ev-1',
      title: 'Camp',
      kind: 'trip',
      start: new Date(2026, 10, 21, 0, 0).toISOString(),
      end: new Date(2026, 10, 23, 0, 0).toISOString(),
      allDay: true,
      memberIds: [],
      createdAt: sampleDate.toISOString(),
      updatedAt: sampleDate.toISOString(),
    };

    expect(formatMonthDay(sampleDate, 'zh')).toBe('11月19日');
    expect(formatMonthDay(sampleDate, 'ja')).toBe('11月19日');
    expect(formatMonthYear(sampleDate, 'ja')).toBe('2026年11月');
    expect(formatMonthYear(sampleDate, 'en')).toContain('2026');
    expect(formatWeekRange(sampleDate, 'en')).toBeTruthy();
    expect(formatWeekRange(sampleDate, 'fr')).toBeTruthy();
    expect(formatDuration(90, 'en')).toBe('1.5 hr');
    expect(formatDuration(45, 'de')).toBe('45 Min.');
    expect(formatDuration(120, 'ja')).toBe('2時間');
    expect(greeting(sampleDate, 'fr')).toBe('Bonjour');
    expect(greeting(sampleDate, 'es')).toBe('Buenos días');
    expect(greeting(sampleDate, 'it')).toBe('Buongiorno');
    expect(formatEventWhen(sampleEvent, sampleDate, 'en')).toContain('All day');
    expect(formatEventWhen(sampleEvent, sampleDate, 'fr')).toContain('Journée');
  });

  it('creates localized sample families for every supported locale', () => {
    const names = new Set(LOCALES.map((item) => createSeedState(new Date(2026, 10, 19), item.id).familyName));
    expect(names.size).toBe(7);
    expect(createSeedState(new Date(2026, 10, 19), 'zh').familyName).toBe('小满一家');
    expect(createSeedState(new Date(2026, 10, 19), 'ja').familyName).toBe('たかはし家');
  });
});

describe('i18n UI switching', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.location.hash = '#/today';
    setLocale('zh', { persist: false });
  });

  afterEach(() => {
    cleanup();
    setLocale('zh', { persist: false });
    window.localStorage.clear();
  });

  it('switches languages live from Settings and persists per device', async () => {
    const user = userEvent.setup();
    render(
      <FamilyProvider initialState={createSeedState(new Date(2026, 10, 19, 9, 0), 'zh')}>
        <UIProvider>
          <App />
        </UIProvider>
      </FamilyProvider>,
    );

    await user.click(screen.getByRole('button', { name: '打开设置' }));
    expect(screen.getByText('语言')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'English' }));
    expect(screen.getByText('Language')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('en-US');
    expect(window.localStorage.getItem('pelemele.locale.v1')).toBe('en');

    await user.click(screen.getByRole('button', { name: 'Français' }));
    expect(screen.getByText('Langue')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr-FR');

    await user.click(screen.getByRole('button', { name: '日本語' }));
    expect(screen.getByText('言語')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('ja-JP');

    await user.click(screen.getByRole('button', { name: '戻る' }));
    expect(screen.getAllByRole('button', { name: 'いっしょ' }).length).toBeGreaterThan(0);
  });
});
