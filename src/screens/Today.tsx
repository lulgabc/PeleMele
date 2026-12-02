import { ArrowRight, CalendarPlus, Sparkles, Users } from 'lucide-react';
import { addDays } from 'date-fns';
import {
  formatCountdown,
  formatDuration,
  formatEventWhen,
  formatMonthDay,
  formatTime,
  greeting,
  weekdayFull,
  weekdayIndex,
  weekDays,
} from '../lib/dates';
import { useI18n } from '../lib/i18n';
import type { CommonWindow } from '../lib/availability';
import { kindMeta } from '../lib/types';
import {
  activeMembers,
  bestWindows,
  eventsForDay,
  nextCommonWindow,
  nextHighlight,
  parents,
} from '../lib/selectors';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { AvatarStack } from '../components/Avatar';
import { Doodle } from '../components/Brand';
import { EmptyState, SectionHead } from '../components/Bits';
import { Timeline } from '../components/Timeline';
import { stickerFor } from '../lib/stickers';

export function TodayScreen() {
  const { state } = useFamily();
  const { go, openCreate, openEdit } = useUI();
  const { locale, t } = useI18n();
  const now = new Date();
  const todayEvents = eventsForDay(state, now);
  const highlight = nextHighlight(state, now);
  const parentMembers = parents(state);
  const parentIds = parentMembers.map((member) => member.id);
  const sharedWindow = parentIds.length >= 2 ? nextCommonWindow(state, parentIds, now) : null;
  const members = activeMembers(state);
  const week = weekDays(now);
  const weekEventCount = week.reduce((sum, day) => sum + eventsForDay(state, day).length, 0);
  const thisWeekSlots = parentIds.length >= 2 ? bestWindows(state, parentIds, 12, 7).length : 0;
  const highlightMembers = highlight
    ? members.filter((member) => highlight.memberIds.length === 0 || highlight.memberIds.includes(member.id))
    : [];
  const highlightAllFamily = Boolean(
    highlight &&
      (highlight.memberIds.length === 0 ||
        members.every((member) => highlight.memberIds.includes(member.id))),
  );

  return (
    <div className="page today-page">
      <section className="hero">
        <span className="hero-blob" aria-hidden="true" />
        <div className="hero-copy">
          <span className="eyebrow eyebrow--strong">
            {weekdayFull(weekdayIndex(now), locale)} · {formatMonthDay(now, locale)}
          </span>
          <h1>
            {greeting(now, locale)}
            {locale === 'zh' || locale === 'ja' ? '，' : ','}
            <br />
            <span className="hero-family">{state.familyName}</span>
            <Doodle variant="star" className="hero-spark" />
          </h1>
          <p className="hero-sub">
            {todayEvents.length > 0
              ? t('today.subWithEvents', { count: todayEvents.length })
              : t('today.subEmpty')}
          </p>
          <div className="hero-actions">
            <button type="button" className="button button--primary" onClick={() => openCreate({ date: now })}>
              <CalendarPlus size={17} strokeWidth={2.5} />
              {t('today.planOne')}
            </button>
            <button type="button" className="button button--ghost" onClick={() => go('together')}>
              {t('today.findTogether')}
              <ArrowRight size={16} strokeWidth={2.4} />
            </button>
          </div>
          <div className="hero-meta">
            <span>{t('today.weekEvents', { count: weekEventCount })}</span>
            <span className="meta-sep" aria-hidden="true" />
            <span>{t('today.weekSlots', { count: thisWeekSlots })}</span>
            {state.isSample && (
              <button type="button" className="hero-sample" onClick={() => go('settings')}>
                {t('today.sampleBadge')}
              </button>
            )}
          </div>
        </div>

        <div className="hero-art">
          {highlight ? (
            <button type="button" className="highlight-card" onClick={() => openEdit(highlight.id)}>
              <span className="highlight-label">
                <Sparkles size={14} strokeWidth={2.4} /> {t('today.nextHighlight')}
              </span>
              <span
                className="highlight-emoji"
                style={{ background: kindMeta(highlight.kind).color }}
                aria-hidden="true"
              >
                {state.stickerMode ? stickerFor(highlight, kindMeta(highlight.kind).emoji) : kindMeta(highlight.kind).emoji}
              </span>
              <span className="highlight-title">{highlight.title}</span>
              <span className="highlight-when">{formatEventWhen(highlight, now, locale)}</span>
              <span className="highlight-foot">
                <span className="highlight-countdown">{formatCountdown(highlight, now, locale)}</span>
                {highlightAllFamily ? (
                  <span className="event-family">
                    <Users size={13} strokeWidth={2.2} aria-hidden="true" />
                    {t('common.family')}
                  </span>
                ) : (
                  <AvatarStack members={highlightMembers} size="xs" max={3} />
                )}
              </span>
            </button>
          ) : (
            <div className="highlight-card highlight-card--empty">
              <span className="highlight-label">{t('today.emptyCalendarLabel')}</span>
              <span className="highlight-title">{t('today.emptyCalendarTitle')}</span>
              <p>{t('today.emptyCalendarDesc')}</p>
              <button type="button" className="button button--soft" onClick={() => openCreate({ date: addDays(now, 2) })}>
                {t('today.startPlanning')}
              </button>
            </div>
          )}
        </div>
      </section>

      <div className="today-grid">
        <section className="panel panel--timeline">
          <SectionHead
            title={todayEvents.length > 0 ? t('today.timelineTitle') : t('today.timelineBlankTitle')}
            action={
              <button type="button" className="icon-button" onClick={() => openCreate({ date: now })} aria-label={t('today.addTodayAria')}>
                <CalendarPlus size={19} strokeWidth={2.3} />
              </button>
            }
          />
          {todayEvents.length > 0 ? (
            <Timeline events={todayEvents} day={now} onEventClick={openEdit} />
          ) : (
            <EmptyState
              title={t('today.emptyTitle')}
              description={t('today.emptyDesc')}
              actionLabel={t('today.emptyAction')}
              onAction={() => openCreate({ date: now })}
            />
          )}
        </section>

        <aside className="today-side">
          <SharedWindowCard window={sharedWindow} parents={parentMembers} onOpen={() => go('together')} />
        </aside>
      </div>
    </div>
  );
}

function SharedWindowCard({
  window,
  parents,
  onOpen,
}: {
  window: CommonWindow | null;
  parents: ReturnType<typeof activeMembers>;
  onOpen: () => void;
}) {
  const { locale, t } = useI18n();
  return (
    <section className="panel shared-card">
      <h2>{t('today.sharedTitle')}</h2>
      {window ? (
        <>
          <p className="shared-when">
            {formatMonthDay(new Date(window.start), locale)} · {weekdayFull(weekdayIndex(new Date(window.start)), locale)}
          </p>
          <p className="shared-time">
            {formatTime(new Date(window.start))} – {formatTime(new Date(window.end))}
          </p>
          <p className="shared-duration">
            {t('today.sharedBothFree', {
              names: parents.map((parent) => parent.name).join(t('common.andJoin')),
              duration: formatDuration(window.durationMin, locale),
            })}
          </p>
          <div className="shared-foot">
            <AvatarStack members={parents} size="sm" />
            <button type="button" className="button button--primary button--small" onClick={onOpen}>
              {t('today.sharedArrange')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="shared-empty">{t('today.sharedEmpty')}</p>
          <button type="button" className="button button--soft button--small" onClick={onOpen}>
            {t('today.sharedGo')}
          </button>
        </>
      )}
    </section>
  );
}
