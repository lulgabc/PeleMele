import { useEffect, useMemo, useState } from 'react';
import { addDays, startOfDay } from 'date-fns';
import { Check, CloudOff, Link2, RefreshCw, ShieldCheck } from 'lucide-react';
import {
  formatDuration,
  formatMonth,
  formatMonthDay,
  formatTime,
  isToday,
  relativeDayLabel,
  weekdayFull,
  weekdayIndex,
  upcomingDays,
} from '../lib/dates';
import { useI18n } from '../lib/i18n';
import {
  activeEvents,
  activeMembers,
  buildBusyMap,
  eventsForDay,
  parents,
} from '../lib/selectors';
import { findCommonWindows, getDayAvailability, rankWindows, type CommonWindow } from '../lib/availability';
import { fetchGoogleBusy, getValidToken, loadGis, requestGoogleToken, resolveGoogleClientId } from '../lib/google';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { Avatar } from '../components/Avatar';
import { EmptyState } from '../components/Bits';

const WINDOWS = [
  { id: 'all', labelKey: 'together.preset.all', start: 8, end: 22 },
  { id: 'evening', labelKey: 'together.preset.evening', start: 18, end: 22 },
  { id: 'day', labelKey: 'together.preset.day', start: 9, end: 18 },
] as const;

const DURATIONS = [60, 90, 120] as const;

export function TogetherScreen() {
  const { state, dispatch } = useFamily();
  const { openCreate, go, toast } = useUI();
  const { locale, bcp47, t } = useI18n();
  const allMembers = activeMembers(state);
  const parentIds = parents(state).map((member) => member.id);
  const [selectedIds, setSelectedIds] = useState<string[]>(parentIds);
  const [windowId, setWindowId] = useState<(typeof WINDOWS)[number]['id']>('all');
  const [minDuration, setMinDuration] = useState<(typeof DURATIONS)[number]>(90);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    void loadGis().catch(() => undefined);
  }, []);

  const validSelected = selectedIds.filter((id) => allMembers.some((member) => member.id === id));
  const selected = validSelected.length > 0 ? validSelected : parentIds;
  const selectedMembers = allMembers.filter((member) => selected.includes(member.id));
  const presets = WINDOWS.find((item) => item.id === windowId) ?? WINDOWS[0];
  const nowMinute = Math.floor(Date.now() / 60_000);
  const now = useMemo(() => new Date(nowMinute * 60_000), [nowMinute]);
  const rangeStart = startOfDay(now);
  const rangeEnd = addDays(rangeStart, 6);
  const selectedKey = selected.join(',');

  const { busyByMember, sourceByMember } = useMemo(
    () => buildBusyMap(state, selected, rangeStart, rangeEnd),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [state, selectedKey, rangeStart.getTime()],
  );

  const windows = useMemo(
    () =>
      findCommonWindows({
        rangeStart,
        rangeEnd,
        memberIds: selected,
        busyByMember,
        events: activeEvents(state),
        windowStartHour: presets.start,
        windowEndHour: presets.end,
        minMinutes: minDuration,
        adaptiveWeekday: windowId === 'all',
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [busyByMember, state, selectedKey, presets.start, presets.end, minDuration, rangeStart.getTime(), windowId],
  );

  const best = useMemo(
    () => rankWindows(windows, now, 3).sort((a, b) => a.start - b.start),
    [windows, now],
  );
  const days = upcomingDays(now, 7);
  const hasDemo = Object.values(sourceByMember).includes('demo');
  const hasGoogle = Object.values(sourceByMember).includes('google');

  const toggleMember = (id: string) => {
    setSelectedIds((current) => {
      const base = current.filter((value) => allMembers.some((member) => member.id === value));
      if (base.includes(id)) {
        if (base.length === 1) return base;
        return base.filter((value) => value !== id);
      }
      return [...base, id];
    });
  };

  const createFromWindow = (window: CommonWindow) => {
    const start = new Date(window.start);
    const end = new Date(window.end);
    openCreate({
      date: start,
      startTime: formatTime(start),
      endTime: formatTime(end),
      title: t('together.defaultEventTitle'),
      kind: 'outing',
      memberIds: selected,
    });
  };

  const openGoogleSettings = () => {
    go('settings');
    window.setTimeout(() => {
      document.getElementById('google')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 220);
  };

  async function refreshGoogle() {
    const clientId = resolveGoogleClientId(state.google.clientId);
    if (!clientId) {
      toast(t('together.toastNeedClientId'), 'info');
      openGoogleSettings();
      return;
    }
    const memberId = state.google.connectedMemberId ?? parentIds[0];
    if (!memberId) return;
    try {
      setSyncing(true);
      let token = getValidToken();
      if (!token) token = await requestGoogleToken(clientId);
      const calendarId = state.google.calendars[memberId] ?? 'primary';
      const blocks = await fetchGoogleBusy(token.accessToken, [{ memberId, calendarId }], rangeStart, addDays(rangeStart, 21));
      dispatch({
        type: 'google/busy',
        memberId,
        blocks,
        rangeStart: rangeStart.toISOString(),
        rangeEnd: addDays(rangeStart, 21).toISOString(),
        account: state.google.account,
        accountName: state.google.accountName,
        accountPicture: state.google.accountPicture,
      });
      toast(t('together.toastSynced', { count: blocks.length }));
    } catch (error) {
      toast(error instanceof Error ? error.message : t('together.toastSyncFail'), 'error');
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="page together-page">
      <div className="page-head">
        <div>
          <span className="eyebrow">{t('together.eyebrow')}</span>
          <h1>{t('together.title')}</h1>
          <p className="page-sub">{t('together.sub')}</p>
        </div>
      </div>

      <section className="panel together-setup">
        <div className="setup-members">
          <span className="setup-label">{t('together.whoLabel', { count: selectedMembers.length })}</span>
          <div className="member-toggle-row" role="group" aria-label={t('together.whoAria')}>
            {allMembers.map((member) => {
              const active = selected.includes(member.id);
              return (
                <button
                  key={member.id}
                  type="button"
                  className={`member-chip ${active ? 'is-active' : ''}`}
                  onClick={() => toggleMember(member.id)}
                  aria-pressed={active}
                >
                  <Avatar member={member} size="xs" />
                  {member.name}
                  {active && <Check size={13} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </div>
        <div className="setup-controls">
          <div className="control-group">
            <span className="control-label">{t('together.windowLabel')}</span>
            <div className="segmented" role="group" aria-label={t('together.windowAria')}>
              {WINDOWS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={windowId === preset.id ? 'is-active' : ''}
                  onClick={() => setWindowId(preset.id)}
                  aria-pressed={windowId === preset.id}
                >
                  {t(preset.labelKey)}
                  <small>
                    {preset.id === 'all'
                      ? t('together.preset.allSub')
                      : `${String(preset.start).padStart(2, '0')}–${String(preset.end).padStart(2, '0')}`}
                  </small>
                </button>
              ))}
            </div>
          </div>
          <div className="control-group">
            <span className="control-label">{t('together.durationLabel')}</span>
            <div className="segmented" role="group" aria-label={t('together.durationAria')}>
              {DURATIONS.map((duration) => (
                <button
                  key={duration}
                  type="button"
                  className={minDuration === duration ? 'is-active' : ''}
                  onClick={() => setMinDuration(duration)}
                  aria-pressed={minDuration === duration}
                >
                  {t('together.durationOption', { n: duration })}
                </button>
              ))}
            </div>
          </div>
          <div className="control-legend">
            <span><i className="legend-busy" aria-hidden="true" /> {t('together.legendBusy')}</span>
            <span><i className="legend-free" aria-hidden="true" /> {t('together.legendFree')}</span>
          </div>
        </div>
      </section>

      <div className={`google-bar ${hasGoogle ? 'has-google' : ''}`}>
        <span className="google-icon" aria-hidden="true">
          {hasGoogle ? <Link2 size={18} strokeWidth={2.2} /> : <CloudOff size={18} strokeWidth={2.2} />}
        </span>
        <div className="google-bar-copy">
          <strong>
            {hasGoogle
              ? `${t('together.googleSignedIn', { account: state.google.account ?? t('together.googleAccountFallback') })}${
                  hasDemo ? t('together.googleOthersDemo') : ''
                }`
              : state.google.demoBusy
                ? t('together.googleUsingDemo')
                : t('together.googleNoData')}
          </strong>
          <span>
            {hasGoogle
              ? t('together.googleLastSync', {
                  time: state.google.lastSyncAt
                    ? new Date(state.google.lastSyncAt).toLocaleString(bcp47, {
                        month: 'numeric',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : t('together.justNow'),
                })
              : t('together.googleDemoSub')}
          </span>
        </div>
        <div className="google-bar-actions">
          {!hasGoogle && (
            <button
              type="button"
              className={`switch ${state.google.demoBusy ? 'is-on' : ''}`}
              role="switch"
              aria-checked={state.google.demoBusy}
              onClick={() =>
                dispatch({ type: 'settings/google', patch: { demoBusy: !state.google.demoBusy } })
              }
            >
              <span className="switch-knob" aria-hidden="true" />
              {t('together.demoSwitch')}
            </button>
          )}
          {hasGoogle ? (
            <button type="button" className="button button--soft button--small" onClick={refreshGoogle} disabled={syncing}>
              <RefreshCw size={15} strokeWidth={2.4} className={syncing ? 'is-spinning' : ''} />
              {syncing ? t('together.syncing') : t('together.refresh')}
            </button>
          ) : (
            <button type="button" className="button button--soft button--small" onClick={openGoogleSettings}>
              <Link2 size={15} strokeWidth={2.4} /> {t('together.connectGoogle')}
            </button>
          )}
        </div>
      </div>

      <section className="best-section">
        <h2 className="section-title">{t('together.bestTitle')}</h2>
        {best.length > 0 ? (
          <div className="best-grid">
            {best.map((window, index) => {
              const start = new Date(window.start);
              return (
                <article key={window.start} className={`best-card ${index === 0 ? 'is-featured' : ''}`}>
                  <div className="best-date">
                    <span>{weekdayFull(weekdayIndex(start), locale)}</span>
                    <strong>{start.getDate()}</strong>
                    <small>{formatMonth(start, locale)}</small>
                  </div>
                  <div className="best-copy">
                    <span className="best-time">
                      {formatTime(start)} – {formatTime(new Date(window.end))}
                    </span>
                    <span className="best-duration">
                      {t('together.bestDuration', { duration: formatDuration(window.durationMin, locale) })}
                    </span>
                  </div>
                  <button type="button" className="button button--primary button--small" onClick={() => createFromWindow(window)}>
                    {t('together.pickThis')}
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title={t('together.noBestTitle')}
            description={t('together.noBestDesc')}
            actionLabel={t('together.try60')}
            onAction={() => setMinDuration(60)}
          />
        )}
      </section>

      <section className="ribbon-section">
        <h2 className="section-title">{t('together.ribbonsTitle')}</h2>
        <div className="ribbon-list">
          {days.map((day) => {
            const availability = getDayAvailability(day, {
              memberIds: selected,
              busyByMember,
              events: activeEvents(state),
              windowStartHour: presets.start,
              windowEndHour: presets.end,
              minMinutes: 15,
              adaptiveWeekday: windowId === 'all',
            });
            const span = availability.end - availability.start;
            const freeSegments = availability.free.filter((segment) => (segment.end - segment.start) / 60_000 >= 15);
            const percent = (time: number) => ((time - availability.start) / span) * 100;
            const dayEvents = eventsForDay(state, day);
            const dayLabel = formatMonthDay(day, locale);
            return (
              <div className="ribbon-row" key={day.toISOString()}>
                <div className={`ribbon-day ${isToday(day, now) ? 'is-today' : ''}`}>
                  <span>{weekdayFull(weekdayIndex(day), locale)}</span>
                  <strong>{day.getDate()}</strong>
                  <small>
                    {t('together.dayEventsShort', {
                      rel: relativeDayLabel(day, now, locale),
                      count: dayEvents.length,
                    })}
                  </small>
                </div>
                <div className="ribbon-main">
                  <div className="ribbon" role="img" aria-label={t('together.ribbonAria', { day: dayLabel })}>
                    <div className="ribbon-track" />
                    {availability.busy.map((block, blockIndex) => (
                      <span
                        key={`busy-${blockIndex}`}
                        className="ribbon-busy"
                        style={{
                          left: `${percent(block.start)}%`,
                          width: `${Math.max(0.8, percent(block.end) - percent(block.start))}%`,
                        }}
                        title={t('together.legendBusy')}
                      />
                    ))}
                    {freeSegments.map((segment) => {
                      const width = percent(segment.end) - percent(segment.start);
                      const duration = (segment.end - segment.start) / 60_000;
                      return (
                        <button
                          key={segment.start}
                          type="button"
                          className="ribbon-free"
                          style={{ left: `${percent(segment.start)}%`, width: `${Math.max(1.2, width)}%` }}
                          onClick={() =>
                            openCreate({
                              date: new Date(segment.start),
                              startTime: formatTime(new Date(segment.start)),
                              endTime: formatTime(new Date(segment.end)),
                              title: t('together.ribbonEventTitle'),
                              kind: 'outing',
                              memberIds: selected,
                            })
                          }
                          aria-label={t('together.freeAria', {
                            day: dayLabel,
                            start: formatTime(new Date(segment.start)),
                            end: formatTime(new Date(segment.end)),
                            duration: formatDuration(duration, locale),
                          })}
                        >
                          {width > 16 && <span>{formatDuration(duration, locale)}</span>}
                        </button>
                      );
                    })}
                  </div>
                  <div className="ribbon-ticks" aria-hidden="true">
                    <span>{formatTime(new Date(availability.start))}</span>
                    <span>{formatTime(new Date((availability.start + availability.end) / 2))}</span>
                    <span>{formatTime(new Date(availability.end))}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <p className="privacy-note">
        <ShieldCheck size={15} strokeWidth={2.2} />
        {t('together.privacyNote')}
      </p>
    </div>
  );
}
