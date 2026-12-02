import { addMonths, isSameWeek, startOfDay } from 'date-fns';
import type { CSSProperties } from 'react';
import { CalendarPlus, ChevronLeft, ChevronRight } from 'lucide-react';
import { formatMonthYear, isToday, monthWeeks } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { eventsForDay, eventsInRange } from '../lib/selectors';
import { kindMeta } from '../lib/types';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { DayOrb } from '../components/DayOrb';
import { StickerFace } from '../components/StickerFace';

export function MonthScreen() {
  const { state } = useFamily();
  const { monthAnchor, setMonthAnchor, openDay, openCreate, openEdit } = useUI();
  const { locale, t } = useI18n();
  const weeks = monthWeeks(monthAnchor);
  const monthStart = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);
  const monthEnd = new Date(monthAnchor.getFullYear(), monthAnchor.getMonth() + 1, 0);
  const monthEvents = eventsInRange(state, monthStart, monthEnd);
  const birthdayCount = monthEvents.filter((event) => event.kind === 'birthday').length;
  const tripCount = monthEvents.filter((event) => event.kind === 'trip').length;
  const today = new Date();
  const addDate =
    monthAnchor.getFullYear() === today.getFullYear() && monthAnchor.getMonth() === today.getMonth()
      ? today
      : new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1);

  return (
    <div className="page month-page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('month.eyebrow')}</span>
          <h1>{formatMonthYear(monthAnchor, locale)}</h1>
          <p className="page-sub">
            {t('month.eventsCount', { count: monthEvents.length })}
            {birthdayCount > 0 ? t('month.birthdaysCount', { count: birthdayCount }) : ''}
            {tripCount > 0 ? t('month.tripsCount', { count: tripCount }) : ''}
          </p>
        </div>
        <div className="head-actions">
          <button
            type="button"
            className="icon-button"
            onClick={() => setMonthAnchor(addMonths(monthAnchor, -1))}
            aria-label={t('month.prevAria')}
          >
            <ChevronLeft size={20} strokeWidth={2.4} />
          </button>
          <button type="button" className="button button--soft button--small" onClick={() => setMonthAnchor(new Date())}>
            {t('month.thisMonth')}
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setMonthAnchor(addMonths(monthAnchor, 1))}
            aria-label={t('month.nextAria')}
          >
            <ChevronRight size={20} strokeWidth={2.4} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => openCreate({ date: addDate })}
            aria-label={t('nav.addEvent')}
          >
            <CalendarPlus size={19} strokeWidth={2.3} />
          </button>
        </div>
      </div>

      <div className="month-bands">
        {weeks.map((week) => {
          const weekStart = week[0]!;
          const currentWeek = isSameWeek(weekStart, new Date(), { weekStartsOn: 1 });
          return (
            <section className={`month-band ${currentWeek ? 'is-current' : ''}`} key={weekStart.toISOString()}>
              <div className="month-band-days">
                {week.map((day) => {
                  const dayEvents = eventsForDay(state, day);
                  const outside = day.getMonth() !== monthAnchor.getMonth();
                  const past = startOfDay(day).getTime() < startOfDay(new Date()).getTime();
                  const active = dayEvents.length > 0;
                  const futureActive = !past && active && !isToday(day);
                  return (
                    <div
                      className={`month-cell ${outside ? 'is-outside' : ''} ${past ? 'is-past' : ''} ${
                        active ? 'has-events' : 'is-empty'
                      } ${futureActive ? 'is-future-active' : ''}`}
                      key={day.toISOString()}
                    >
                      <DayOrb
                        date={day}
                        events={dayEvents}
                        variant="month"
                        dim={outside}
                        onClick={() => openDay(day)}
                      />
                      {state.stickerMode && active && (
                        <span className="month-stickers">
                          {dayEvents.slice(0, 2).map((event) => (
                            <button
                              key={event.id}
                              type="button"
                              className="month-sticker-button"
                              onClick={() => openEdit(event.id)}
                              aria-label={t('month.editAria', { title: event.title })}
                            >
                              <StickerFace
                                emoji={event.sticker ?? kindMeta(event.kind).emoji}
                                kindColor={kindMeta(event.kind).color}
                                size="xxs"
                                tilt={(event.id.charCodeAt(event.id.length - 1) % 5) - 2}
                              />
                            </button>
                          ))}
                        </span>
                      )}
                      <div className="month-cell-events">
                        {dayEvents.slice(0, 2).map((event) => (
                          <button
                            key={event.id}
                            type="button"
                            className="month-chip"
                            style={{ '--kind': kindMeta(event.kind).color } as CSSProperties}
                            onClick={() => openEdit(event.id)}
                            title={event.title}
                          >
                            {state.stickerMode && (
                              <StickerFace
                                emoji={event.sticker ?? kindMeta(event.kind).emoji}
                                kindColor={kindMeta(event.kind).color}
                                size="xxs"
                                tilt={(event.id.charCodeAt(event.id.length - 1) % 5) - 2}
                              />
                            )}
                            <span className="month-chip-label">{event.title}</span>
                          </button>
                        ))}
                        {dayEvents.length > 2 && (
                          <button type="button" className="month-more" onClick={() => openDay(day)}>
                            +{dayEvents.length - 2}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <p className="month-hint">{t('month.hint')}</p>
    </div>
  );
}
