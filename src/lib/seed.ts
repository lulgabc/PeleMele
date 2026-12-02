import { addDays, startOfDay, set } from 'date-fns';
import type { AppState, BusyBlock, FamilyEvent, GoogleConfig, Member } from './types';
import { iso, uid, weekStart } from './dates';
import { getLocale, type Locale } from './i18n';
import { SEED_TEMPLATES } from './i18n/seedData';

function at(day: Date, hours: number, minutes = 0): Date {
  return set(day, { hours, minutes, seconds: 0, milliseconds: 0 });
}

function allDay(day: Date, nights = 1): { start: string; end: string } {
  const start = startOfDay(day);
  return { start: iso(start), end: iso(addDays(start, nights)) };
}

function nextWeekday(from: Date, target: number): Date {
  const current = (from.getDay() + 6) % 7;
  let delta = (target - current + 7) % 7;
  if (delta === 0) delta = 7;
  return addDays(startOfDay(from), delta);
}

export function createSeedState(now = new Date(), locale: Locale = getLocale()): AppState {
  const tpl = SEED_TEMPLATES[locale] ?? SEED_TEMPLATES.zh;
  const nowIso = now.toISOString();
  const today = startOfDay(now);
  const monday = weekStart(today);
  let saturday = addDays(monday, 5);
  if (today.getDay() === 0) saturday = addDays(saturday, 7);
  const sunday = addDays(saturday, 1);

  const dad: Member = {
    id: 'm-dad',
    name: tpl.members.dad,
    role: 'parent',
    color: '#FF6B57',
    emoji: '🦊',
    birthday: '1988-04-12',
    updatedAt: nowIso,
  };
  const mom: Member = {
    id: 'm-mom',
    name: tpl.members.mom,
    role: 'parent',
    color: '#20AE96',
    emoji: '🐰',
    birthday: '1990-09-08',
    updatedAt: nowIso,
  };
  const dou: Member = {
    id: 'm-dou',
    name: tpl.members.dou,
    role: 'child',
    color: '#F0A93C',
    emoji: '🐯',
    birthday: '2018-06-01',
    updatedAt: nowIso,
  };
  const guo: Member = {
    id: 'm-guo',
    name: tpl.members.guo,
    role: 'child',
    color: '#9B7BF0',
    emoji: '🐣',
    birthday: '2021-11-02',
    updatedAt: nowIso,
  };
  const members = [dad, mom, dou, guo];
  const everyone = members.map((member) => member.id);

  const event = (
    title: string,
    kind: FamilyEvent['kind'],
    start: Date,
    end: Date,
    memberIds: string[],
    options: Partial<Pick<FamilyEvent, 'location' | 'notes' | 'allDay' | 'sticker'>> = {},
  ): FamilyEvent => ({
    id: uid('ev'),
    title,
    kind,
    sticker: options.sticker,
    start: iso(start),
    end: iso(end),
    allDay: options.allDay ?? false,
    location: options.location,
    notes: options.notes,
    memberIds,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const campingRange = allDay(saturday, 2);
  const beachSaturday = addDays(saturday, 14);
  const beachRange = allDay(beachSaturday, 3);

  const e = tpl.events;
  const events: FamilyEvent[] = [
    event(e[0].title, 'routine', at(today, 19, 30), at(today, 21, 15), everyone, {
      notes: e[0].notes,
      sticker: '🍿',
    }),
    event(e[1].title, 'routine', at(addDays(today, 1), 16, 30), at(addDays(today, 1), 17, 30), [mom.id, dou.id], {
      location: e[1].location,
      sticker: '🏊',
    }),
    {
      ...event(e[2].title, 'trip', new Date(campingRange.start), new Date(campingRange.end), everyone, {
        allDay: true,
        location: e[2].location,
        notes: e[2].notes,
        sticker: '🏕️',
      }),
    },
    event(e[3].title, 'birthday', at(sunday, 11, 30), at(sunday, 14, 30), everyone, {
      location: e[3].location,
      notes: e[3].notes,
      sticker: '🎂',
    }),
    event(e[4].title, 'routine', at(nextWeekday(now, 2), 10), at(nextWeekday(now, 2), 10, 45), [mom.id, guo.id], {
      location: e[4].location,
      sticker: '🦷',
    }),
    event(e[5].title, 'gather', at(nextWeekday(now, 4), 18, 30), at(nextWeekday(now, 4), 21), everyone, {
      location: e[5].location,
      notes: e[5].notes,
      sticker: '🍜',
    }),
    event(e[6].title, 'outing', at(addDays(saturday, 7), 9, 30), at(addDays(saturday, 7), 11), [dad.id, dou.id], {
      location: e[6].location,
      sticker: '⚽',
    }),
    event(e[7].title, 'birthday', at(addDays(saturday, 7), 15), at(addDays(saturday, 7), 17, 30), [mom.id, dou.id], {
      location: e[7].location,
      sticker: '🎈',
    }),
    event(e[8].title, 'outing', at(addDays(sunday, 7), 10), at(addDays(sunday, 7), 13), everyone, {
      location: e[8].location,
      notes: e[8].notes,
      sticker: '🧺',
    }),
    {
      ...event(e[9].title, 'trip', new Date(beachRange.start), new Date(beachRange.end), everyone, {
        allDay: true,
        location: e[9].location,
        notes: e[9].notes,
        sticker: '🌊',
      }),
    },
    event(e[10].title, 'birthday', at(addDays(today, 9), 18, 30), at(addDays(today, 9), 21), everyone, {
      location: e[10].location,
      notes: e[10].notes,
      sticker: '💐',
    }),
    event(e[11].title, 'routine', at(nextWeekday(now, 1), 18), at(nextWeekday(now, 1), 19, 30), [dad.id, mom.id], {
      location: e[11].location,
      sticker: '📚',
    }),
  ];

  const google: GoogleConfig = {
    clientId: '',
    connectedMemberId: null,
    account: null,
    accountName: null,
    accountPicture: null,
    calendars: { [dad.id]: 'primary', [mom.id]: 'primary' },
    busy: [],
    busyMeta: {},
    demoBusy: true,
    lastSyncAt: null,
  };

  return {
    schemaVersion: 1,
    familyName: tpl.familyName,
    members,
    events,
    google,
    skin: 'peach',
    customTheme: null,
    stickerMode: true,
    weekStartsOn: 1,
    onboardingSeen: false,
    isSample: true,
    updatedAt: nowIso,
    prefsUpdatedAt: nowIso,
  };
}

// ---------------------------------------------------------------------------
// Deterministic demo busy blocks. Clearly labelled in the UI, never presented
// as real Google data.
// ---------------------------------------------------------------------------

function hashString(value: string): number {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createDemoBusy(members: Member[], from: Date, days = 14): BusyBlock[] {
  const blocks: BusyBlock[] = [];
  const parents = members.filter((member) => member.role === 'parent');

  for (let offset = 0; offset < days; offset += 1) {
    const day = addDays(startOfDay(from), offset);
    const weekend = day.getDay() === 0 || day.getDay() === 6;

    for (const parent of parents) {
      const random = mulberry32(hashString(`${parent.id}:${day.toISOString().slice(0, 10)}`));
      const push = (startHour: number, startMinute: number, endHour: number, endMinute: number) => {
        blocks.push({
          memberId: parent.id,
          start: iso(at(day, startHour, startMinute)),
          end: iso(at(day, endHour, endMinute)),
          source: 'demo',
        });
      };

      if (weekend) {
        const roll = random();
        if (roll > 0.66) push(10, 0, 12, 0);
        else if (roll > 0.38) push(15, 0, 17, 30);
      } else {
        if (random() > 0.18) push(9, 30, 12, 0);
        if (random() > 0.12) push(13, 30, 18, 0);
        if (random() > 0.82) push(19, 30, 20, 30);
      }
    }
  }
  return blocks;
}
