import { useMemo, useState, type CSSProperties } from 'react';
import { Sparkles, Trash2 } from 'lucide-react';
import { addDays, parseISO, startOfDay, subDays } from 'date-fns';
import {
  dateInputValue,
  formatDuration,
  iso,
  timeInputValue,
  toDateTime,
  uid,
} from '../lib/dates';
import { useI18n, type MessageKey } from '../lib/i18n';
import { findConflicts } from '../lib/availability';
import { EVENT_KINDS, kindMeta, type EventKind, type FamilyEvent } from '../lib/types';
import { STICKER_CHOICES } from '../lib/stickers';
import { activeMembers } from '../lib/selectors';
import type { EventPrefill } from '../state/UIContext';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { Avatar } from '../components/Avatar';
import { Sheet } from '../components/Sheet';
import { StickerFace } from '../components/StickerFace';

export function EventSheet() {
  const { state, dispatch } = useFamily();
  const { eventSheet, closeEventSheet, toast } = useUI();
  const { t } = useI18n();
  const members = activeMembers(state);
  if (!eventSheet) return null;

  const existing =
    eventSheet.mode === 'edit'
      ? state.events.find((event) => event.id === eventSheet.eventId && !event.deletedAt)
      : undefined;
  if (eventSheet.mode === 'edit' && !existing) return null;

  return (
    <Sheet
      open
      onClose={closeEventSheet}
      title={existing ? t('event.editTitle') : t('event.newTitle')}
      eyebrow={existing ? t('event.editEyebrow') : t('event.newEyebrow')}
      size="md"
    >
      <EventForm
        key={existing?.id ?? `new-${eventSheet.prefill?.date?.toISOString() ?? 'now'}-${eventSheet.prefill?.startTime ?? ''}-${eventSheet.prefill?.sticker ?? ''}`}
        existing={existing ?? null}
        prefill={eventSheet.prefill}
        members={members}
        events={state.events}
        stickersOn={state.stickerMode}
        onClose={closeEventSheet}
        onSave={(event) => {
          dispatch({ type: 'event/upsert', event });
          closeEventSheet();
          const sticker = event.sticker?.trim();
          toast(
            t(existing ? 'event.toastUpdated' : 'event.toastCreated', {
              sticker: sticker ? `${sticker} ` : '',
            }),
          );
        }}
        onDelete={(event) => {
          dispatch({ type: 'event/delete', id: event.id });
          closeEventSheet();
          toast(t('event.toastDeleted', { sticker: event.sticker?.trim() || '✨' }), 'info');
        }}
      />
    </Sheet>
  );
}

function EventForm({
  existing,
  prefill,
  members,
  events,
  stickersOn,
  onClose,
  onSave,
  onDelete,
}: {
  existing: FamilyEvent | null;
  prefill?: EventPrefill;
  members: ReturnType<typeof activeMembers>;
  events: FamilyEvent[];
  stickersOn: boolean;
  onClose: () => void;
  onSave: (event: FamilyEvent) => void;
  onDelete: (event: FamilyEvent) => void;
}) {
  const { locale, t } = useI18n();
  const defaultAllDay = existing?.allDay ?? prefill?.allDay ?? false;
  const fallbackStart = prefill?.date
    ? toDateTime(dateInputValue(prefill.date), prefill.startTime ?? '10:00')
    : nextHour();
  const initialStart = existing ? parseISO(existing.start) : fallbackStart;
  let initialEnd = existing
    ? parseISO(existing.end)
    : prefill?.date && prefill.endTime
      ? toDateTime(dateInputValue(prefill.date), prefill.endTime)
      : new Date(initialStart.getTime() + 2 * 60 * 60 * 1000);
  if (!existing && !defaultAllDay && initialEnd.getTime() <= initialStart.getTime()) {
    initialEnd = addDays(initialEnd, 1);
  }

  const initialEndDay =
    defaultAllDay && initialEnd.getHours() === 0 && initialEnd.getMinutes() === 0
      ? subDays(startOfDay(initialEnd), 1)
      : initialEnd;

  const [kind, setKind] = useState<EventKind>((existing?.kind ?? prefill?.kind ?? 'outing') as EventKind);
  const [sticker, setSticker] = useState(
    existing?.sticker ?? prefill?.sticker ?? kindMeta(existing?.kind ?? prefill?.kind ?? 'outing').emoji,
  );
  const [stickerTouched, setStickerTouched] = useState(Boolean(existing?.sticker || prefill?.sticker));
  const [title, setTitle] = useState(existing?.title ?? prefill?.title ?? '');
  const [allDay, setAllDay] = useState(defaultAllDay);
  const [startDate, setStartDate] = useState(
    dateInputValue(existing?.allDay ? startOfDay(initialStart) : initialStart),
  );
  const [endDate, setEndDate] = useState(
    dateInputValue(defaultAllDay ? initialEndDay : initialEnd),
  );
  const [startTime, setStartTime] = useState(
    timeInputValue(existing?.allDay ? new Date(2020, 0, 1, 10, 0) : initialStart),
  );
  const [endTime, setEndTime] = useState(
    timeInputValue(existing?.allDay ? new Date(2020, 0, 1, 12, 0) : initialEnd),
  );
  const [selected, setSelected] = useState<string[]>(() => {
    const proposed = existing
      ? existing.memberIds.length === 0
        ? members.map((member) => member.id)
        : existing.memberIds
      : prefill?.memberIds ?? members.map((member) => member.id);
    const valid = proposed.filter((id) => members.some((member) => member.id === id));
    return valid.length > 0 ? valid : members.map((member) => member.id);
  });
  const [location, setLocation] = useState(existing?.location ?? prefill?.location ?? '');
  const [notes, setNotes] = useState(existing?.notes ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const allSelected = selected.length === members.length;
  const memberIds = allSelected ? [] : selected;

  const start = useMemo(() => {
    if (allDay) return startOfDay(toDateTime(startDate, '00:00'));
    return toDateTime(startDate, startTime);
  }, [allDay, startDate, startTime]);

  const end = useMemo(() => {
    if (allDay) return addDays(startOfDay(toDateTime(endDate, '00:00')), 1);
    return toDateTime(endDate, endTime);
  }, [allDay, endDate, endTime]);

  const rangeValid = end.getTime() > start.getTime();
  const conflicts = useMemo(() => {
    if (!rangeValid) return [];
    return findConflicts(
      { id: existing?.id, start: iso(start), end: iso(end), memberIds },
      events,
    );
  }, [start, end, memberIds, existing?.id, rangeValid, events]);

  const durationMinutes = (end.getTime() - start.getTime()) / 60_000;
  const canSave = title.trim().length > 0 && rangeValid;

  const toggleMember = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) {
        if (current.length === 1) return current;
        return current.filter((value) => value !== id);
      }
      return [...current, id];
    });
  };

  const selectKind = (next: EventKind) => {
    setKind(next);
    if (!stickerTouched) setSticker(kindMeta(next).emoji);
  };

  const save = () => {
    if (!canSave) return;
    const stamp = new Date().toISOString();
    onSave({
      id: existing?.id ?? uid('ev'),
      title: title.trim(),
      kind,
      sticker: sticker.trim() || undefined,
      start: iso(start),
      end: iso(end),
      allDay,
      location: location.trim() || undefined,
      notes: notes.trim() || undefined,
      memberIds,
      createdAt: existing?.createdAt ?? stamp,
      updatedAt: stamp,
    });
  };

  return (
    <div className="event-form">
      <div className="field">
        <span className="field-label">{t('event.kindLabel')}</span>
        <div className="kind-grid" role="group" aria-label={t('event.kindAria')}>
          {EVENT_KINDS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`kind-option ${kind === item.id ? 'is-active' : ''}`}
              style={{ '--kind': item.color } as CSSProperties}
              onClick={() => selectKind(item.id)}
              aria-pressed={kind === item.id}
            >
              <span className="kind-emoji" aria-hidden="true">{item.emoji}</span>
              {t(`kind.${item.id}` as MessageKey)}
            </button>
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field-label">{t('event.titleLabel')}</span>
        <span className="title-with-sticker">
          {stickersOn && <StickerFace emoji={sticker} kindColor={kindMeta(kind).color} size="md" tilt={-4} />}
          <input
            className="input input--title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder={t('event.titlePlaceholder')}
            maxLength={48}
            data-autofocus
          />
        </span>
      </label>

      {stickersOn && (
        <div className="field">
          <div className="field-row">
            <span className="field-label">{t('event.stickerLabel')}</span>
            <span className="field-hint">{t('event.stickerHint')}</span>
          </div>
          <div className="sticker-picker" role="group" aria-label={t('event.stickerPickerAria')}>
            {STICKER_CHOICES.map((emoji, index) => (
              <button
                key={emoji}
                type="button"
                className={`sticker-choice ${sticker === emoji ? 'is-active' : ''}`}
                onClick={() => {
                  setSticker(emoji);
                  setStickerTouched(true);
                }}
                aria-pressed={sticker === emoji}
                aria-label={t('event.stickerChoiceAria', { emoji })}
              >
                <StickerFace
                  emoji={emoji}
                  kindColor={kindMeta(kind).color}
                  size="xs"
                  tilt={(index % 5) - 2}
                />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="field">
        <div className="field-row">
          <span className="field-label">{t('event.timeLabel')}</span>
          <button
            type="button"
            className={`switch ${allDay ? 'is-on' : ''}`}
            role="switch"
            aria-checked={allDay}
            onClick={() => setAllDay((value) => !value)}
          >
            <span className="switch-knob" aria-hidden="true" />
            {t('common.allDay')}
          </button>
        </div>
        <div className="date-range">
          <div className="date-block">
            <span className="date-block-label">{t('event.start')}</span>
            <input
              className="input"
              type="date"
              value={startDate}
              onChange={(event) => {
                const value = event.target.value;
                setStartDate(value);
                if (value > endDate) setEndDate(value);
              }}
            />
            {!allDay && (
              <input
                className="input"
                type="time"
                step={900}
                value={startTime}
                onChange={(event) => setStartTime(event.target.value)}
                aria-label={t('event.startTimeAria')}
              />
            )}
          </div>
          <span className="date-arrow" aria-hidden="true">→</span>
          <div className="date-block">
            <span className="date-block-label">{t('event.end')}</span>
            <input
              className="input"
              type="date"
              value={endDate}
              min={startDate}
              onChange={(event) => setEndDate(event.target.value)}
            />
            {!allDay && (
              <input
                className="input"
                type="time"
                step={900}
                value={endTime}
                onChange={(event) => setEndTime(event.target.value)}
                aria-label={t('event.endTimeAria')}
              />
            )}
          </div>
        </div>
        <div className="duration-hint">
          {rangeValid
            ? allDay
              ? t('event.allDayDays', { days: Math.max(1, Math.round(durationMinutes / 1440)) })
              : formatDuration(durationMinutes, locale)
            : t('event.invalidRange')}
        </div>
      </div>

      <div className="field">
        <div className="field-row">
          <span className="field-label">{t('event.whoLabel')}</span>
          {allSelected ? (
            <span className="field-hint">{t('event.allFamilyGoing')}</span>
          ) : (
            <button
              type="button"
              className="text-button"
              onClick={() => setSelected(members.map((member) => member.id))}
            >
              {t('event.selectAllFamily')}
            </button>
          )}
        </div>
        <div className="participant-grid" role="group" aria-label={t('event.participantsAria')}>
          {members.map((member) => {
            const active = selected.includes(member.id);
            return (
              <button
                key={member.id}
                type="button"
                className={`participant-chip ${active ? 'is-active' : ''}`}
                onClick={() => toggleMember(member.id)}
                aria-pressed={active}
              >
                <Avatar member={member} size="xs" />
                {member.name}
              </button>
            );
          })}
        </div>
        {allSelected && <p className="field-hint">{t('event.allFamilyHint')}</p>}
      </div>

      <div className="field-row-two">
        <label className="field">
          <span className="field-label">{t('event.locationLabel')}</span>
          <input
            className="input"
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder={t('event.locationPlaceholder')}
            maxLength={60}
          />
        </label>
        <label className="field">
          <span className="field-label">{t('event.notesLabel')}</span>
          <input
            className="input"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            placeholder={t('event.notesPlaceholder')}
            maxLength={120}
          />
        </label>
      </div>

      {conflicts.length > 0 && (
        <div className="conflict-card" role="status">
          <strong>{t('event.conflictTitle', { count: conflicts.length })}</strong>
          {conflicts.slice(0, 2).map((conflict) => (
            <span key={conflict.event.id}>
              {t('event.conflictItem', {
                title: conflict.event.title,
                duration: formatDuration(conflict.overlapMinutes, locale),
              })}
            </span>
          ))}
          <em>{t('event.conflictHint')}</em>
        </div>
      )}

      <div className="footer-split event-form-footer">
        {existing ? (
          confirmDelete ? (
            <span className="inline-confirm">
              {t('event.deleteConfirm')}
              <button type="button" className="text-button text-button--danger" onClick={() => onDelete(existing)}>
                {t('common.delete')}
              </button>
              <button type="button" className="text-button" onClick={() => setConfirmDelete(false)}>
                {t('common.cancel')}
              </button>
            </span>
          ) : (
            <button type="button" className="text-button text-button--danger" onClick={() => setConfirmDelete(true)}>
              <Trash2 size={15} strokeWidth={2.3} /> {t('event.tearOff')}
            </button>
          )
        ) : (
          <span className="event-form-note">{t('event.formHint')}</span>
        )}
        <div className="event-form-actions">
          <button type="button" className="button button--ghost" onClick={onClose}>
            {t('common.cancel')}
          </button>
          <button type="button" className="button button--primary" onClick={save} disabled={!canSave}>
            <Sparkles size={16} strokeWidth={2.4} />
            {existing ? t('event.saveEdit') : t('event.putInCalendar')}
          </button>
        </div>
      </div>
    </div>
  );
}

function nextHour(): Date {
  const next = new Date();
  next.setMinutes(0, 0, 0);
  next.setHours(next.getHours() + 1);
  return next;
}
