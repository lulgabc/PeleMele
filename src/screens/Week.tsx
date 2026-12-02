import { addDays, getISOWeek } from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  eventsInRange,
  busiestMember,
  commonWindows,
  eventsForDay,
  parents,
} from '../lib/selectors';
import {
  formatMonthDay,
  formatWeekRange,
  isToday,
  weekdayFull,
  weekdayIndex,
  weekDays,
} from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { EmptyState } from '../components/Bits';
import { WeekWave } from '../components/DayOrb';
import { Timeline } from '../components/Timeline';

export function WeekScreen() {
  const { state } = useFamily();
  const { weekDay, selectWeekDay, openCreate, openEdit } = useUI();
  const { locale, t } = useI18n();
  const days = weekDays(weekDay);
  const selectedEvents = eventsForDay(state, weekDay);
  const rangeStart = days[0]!;
  const rangeEnd = days[6]!;
  const weekEvents = eventsInRange(state, rangeStart, rangeEnd);
  const parentIds = parents(state).map((member) => member.id);
  const slots = parentIds.length >= 2
    ? commonWindows(state, { memberIds: parentIds, days: 7, now: rangeStart, minMinutes: 90 })
    : [];
  const busy = busiestMember(state, rangeStart, rangeEnd);

  return (
    <div className="page week-page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('week.eyebrow', { week: getISOWeek(weekDay) })}</span>
          <h1>{t('week.title')}</h1>
          <p className="page-sub">{formatWeekRange(weekDay, locale)}</p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => selectWeekDay(addDays(weekDay, -7))}
            aria-label={t('week.prevAria')}
          >
            <ChevronLeft size={20} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className="button button--soft button--small"
            onClick={() => selectWeekDay(new Date())}
          >
            {t('date.today')}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => selectWeekDay(addDays(weekDay, 7))}
            aria-label={t('week.nextAria')}
          >
            <ChevronRight size={20} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => openCreate({ date: weekDay })}
            aria-label={t('nav.addEvent')}
          >
            <CalendarPlus size={19} strokeWidth={2.3} />
          </button>
        </div>
      </div>

      <WeekWave days={days} selected={weekDay} eventsForDay={(day) => eventsForDay(state, day)} onSelect={selectWeekDay} />

      <div className="week-summary">
        <span>{t('week.eventsCount', { count: weekEvents.length })}</span>
        <span className="summary-sep" aria-hidden="true" />
        <span>{t('week.slotsCount', { count: slots.length })}</span>
        {busy && (
          <span className="week-summary-muted">
            <i style={{ background: busy.member.color }} aria-hidden="true" />
            {t('week.busiest', { name: busy.member.name })}
          </span>
        )}
      </div>

      <section className={`day-canvas ${isToday(weekDay) ? 'is-today' : ''}`}>
        <div className="day-canvas-head">
          <div className="day-hero-date" aria-hidden="true">
            <span>{weekdayFull(weekdayIndex(weekDay), locale)}</span>
            <strong>{weekDay.getDate()}</strong>
          </div>
          <div className="day-canvas-copy">
            <h2>
              {formatMonthDay(weekDay, locale)} ·{' '}
              {selectedEvents.length > 0 ? t('week.dayCount', { count: selectedEvents.length }) : t('week.dayBlank')}
            </h2>
          </div>
        </div>

        {selectedEvents.length > 0 ? (
          <Timeline events={selectedEvents} day={weekDay} onEventClick={openEdit} variant="story" />
        ) : (
          <EmptyState
            title={t('week.emptyTitle')}
            description={t('week.emptyDesc')}
            actionLabel={t('week.emptyAction')}
            onAction={() => openCreate({ date: weekDay })}
          />
        )}
      </section>
    </div>
  );
}
