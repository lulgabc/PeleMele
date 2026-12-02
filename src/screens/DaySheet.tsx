import { CalendarPlus, Waves } from 'lucide-react';
import { eventsForDay } from '../lib/selectors';
import { formatMonthDay, weekdayFull, weekdayIndex } from '../lib/dates';
import { useI18n } from '../lib/i18n';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { EventCard } from '../components/EventCard';
import { Sheet } from '../components/Sheet';

export function DaySheet() {
  const { state } = useFamily();
  const { daySheet, closeDay, openCreate, openEdit, selectWeekDay, go, toast } = useUI();
  const { locale, t } = useI18n();
  if (!daySheet) return null;
  const events = eventsForDay(state, daySheet);

  return (
    <Sheet
      open
      onClose={closeDay}
      title={`${formatMonthDay(daySheet, locale)} · ${weekdayFull(weekdayIndex(daySheet), locale)}`}
      eyebrow={t('day.eyebrow')}
      size="md"
    >
      <div className="day-sheet-actions">
        <button
          type="button"
          className="button button--primary button--small"
          onClick={() => {
            closeDay();
            openCreate({ date: daySheet });
          }}
        >
          <CalendarPlus size={16} strokeWidth={2.5} /> {t('day.add')}
        </button>
        <button
          type="button"
          className="button button--ghost button--small"
          onClick={() => {
            selectWeekDay(daySheet);
            go('week');
            closeDay();
            toast(t('day.jumpedToast'), 'info');
          }}
        >
          <Waves size={16} strokeWidth={2.2} /> {t('day.viewInWeek')}
        </button>
      </div>

      {events.length > 0 ? (
        <div className="day-sheet-list">
          {events.map((event) => (
            <EventCard
              key={event.id}
              event={event}
              showNotes
              onClick={() => {
                closeDay();
                openEdit(event.id);
              }}
            />
          ))}
        </div>
      ) : (
        <div className="day-sheet-empty">
          <span aria-hidden="true">🌿</span>
          <p>{t('day.empty')}</p>
        </div>
      )}
    </Sheet>
  );
}
