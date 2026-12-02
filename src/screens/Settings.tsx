import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  ArrowLeft,
  Check,
  ChevronDown,
  Download,
  ExternalLink,
  Globe,
  Info,
  Link2,
  LogIn,
  LogOut,
  Palette,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { addDays, startOfDay } from 'date-fns';
import {
  DEFAULT_GOOGLE_CLIENT_ID,
  fetchGoogleAccount,
  fetchGoogleBusy,
  getValidToken,
  loadGis,
  requestGoogleToken,
  resolveGoogleClientId,
  revokeGoogleToken,
} from '../lib/google';
import { dayKey, formatMonthDay } from '../lib/dates';
import { LOCALES, useI18n, type MessageKey } from '../lib/i18n';
import { createSeedState } from '../lib/seed';
import { parseStateFile, serializeState } from '../lib/storage';
import { SKINS, skinById } from '../lib/themes';
import type { Member } from '../lib/types';
import { activeMembers, parents } from '../lib/selectors';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';
import { Avatar } from '../components/Avatar';
import { BrandLockup } from '../components/Brand';
import { MemberEditor } from '../components/MemberEditor';
import { StickerFace } from '../components/StickerFace';
import { SyncSettings } from '../components/SyncSettings';

export function SettingsScreen() {
  const { state, dispatch } = useFamily();
  const { go, settingsReturn, toast } = useUI();
  const { locale, bcp47, setLocale, t } = useI18n();
  const members = activeMembers(state);
  const parentMembers = parents(state);
  const isNative = Capacitor.isNativePlatform();
  const [editingMember, setEditingMember] = useState<Member | 'new' | null>(null);
  const [googleMemberId, setGoogleMemberId] = useState(
    state.google.connectedMemberId ?? parentMembers[0]?.id ?? '',
  );
  const [calendarId, setCalendarId] = useState(
    state.google.calendars[state.google.connectedMemberId ?? parentMembers[0]?.id ?? ''] ?? 'primary',
  );
  const [syncing, setSyncing] = useState(false);
  const [disconnectConfirm, setDisconnectConfirm] = useState(false);
  const [resetConfirm, setResetConfirm] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const googleConfigRef = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    // Preload before the login click so the OAuth popup keeps the user gesture.
    void loadGis().catch(() => undefined);
  }, []);

  const configuredClientId = resolveGoogleClientId(state.google.clientId);
  const selectedGoogleMember = parentMembers.find((member) => member.id === googleMemberId) ?? parentMembers[0];
  const targetGoogleMemberId = selectedGoogleMember?.id ?? '';
  const connectedGoogleMember = parentMembers.find((member) => member.id === state.google.connectedMemberId);
  const activeGoogleAccount =
    targetGoogleMemberId && state.google.connectedMemberId === targetGoogleMemberId && state.google.account
      ? {
          email: state.google.account,
          name: state.google.accountName ?? '',
          picture: state.google.accountPicture ?? '',
        }
      : null;
  const rawBusyMeta = targetGoogleMemberId ? state.google.busyMeta[targetGoogleMemberId] : undefined;
  const activeBusyMeta = rawBusyMeta && !rawBusyMeta.clearedAt ? rawBusyMeta : undefined;

  const customBase = state.customTheme ?? {
    bg: skinById(state.skin).swatches[0]!,
    primary: skinById(state.skin).swatches[1]!,
    accent: skinById(state.skin).swatches[2]!,
  };

  const googleStatus = useMemo(
    () =>
      parentMembers.map((member) => {
        const meta = state.google.busyMeta[member.id];
        const synced = Boolean(meta && !meta.clearedAt);
        return {
          member,
          synced,
          meta: synced ? meta : undefined,
        };
      }),
    [parentMembers, state.google.busyMeta],
  );

  const saveMember = (member: Member) => {
    dispatch({ type: 'member/upsert', member });
    setEditingMember(null);
    toast(t('settings.memberSaved', { name: member.name }));
  };

  const deleteMember = (member: Member) => {
    dispatch({ type: 'member/delete', id: member.id });
    setEditingMember(null);
    toast(t('settings.memberRemoved', { name: member.name }), 'info');
  };

  async function connectGoogle(mode: 'login' | 'refresh' = 'login') {
    if (!configuredClientId) {
      googleConfigRef.current?.setAttribute('open', 'true');
      googleConfigRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      toast(t('settings.toastNeedClientId'), 'error');
      return;
    }
    if (!targetGoogleMemberId) {
      toast(t('settings.toastSelectParent'), 'error');
      return;
    }
    setSyncing(true);
    try {
      const token =
        mode === 'refresh'
          ? getValidToken() ?? (await requestGoogleToken(configuredClientId))
          : await requestGoogleToken(configuredClientId, { selectAccount: true });
      const account = await fetchGoogleAccount(token.accessToken);
      const rangeStart = startOfDay(new Date());
      const rangeEnd = addDays(rangeStart, 21);
      const resolvedCalendarId = calendarId.trim() || 'primary';
      const blocks = await fetchGoogleBusy(
        token.accessToken,
        [{ memberId: targetGoogleMemberId, calendarId: resolvedCalendarId }],
        rangeStart,
        rangeEnd,
      );
      dispatch({
        type: 'settings/google',
        patch: { calendars: { ...state.google.calendars, [targetGoogleMemberId]: resolvedCalendarId } },
      });
      dispatch({
        type: 'google/busy',
        memberId: targetGoogleMemberId,
        blocks,
        rangeStart: rangeStart.toISOString(),
        rangeEnd: rangeEnd.toISOString(),
        account: account.email,
        accountName: account.name,
        accountPicture: account.picture,
      });
      const name = members.find((member) => member.id === targetGoogleMemberId)?.name ?? t('common.memberFallback');
      toast(
        mode === 'refresh'
          ? t('settings.toastRefreshed', { name, count: blocks.length })
          : t('settings.toastSignedIn', { email: account.email, name, count: blocks.length }),
      );
    } catch (error) {
      toast(error instanceof Error ? error.message : t('settings.toastGoogleFail'), 'error');
    } finally {
      setSyncing(false);
    }
  }

  async function disconnectGoogle() {
    await revokeGoogleToken();
    dispatch({ type: 'google/disconnect' });
    setDisconnectConfirm(false);
    toast(t('settings.toastSignedOut'), 'info');
  }

  function exportData() {
    const blob = new Blob([serializeState(state)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pelemele-${dayKey(new Date())}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    toast(t('settings.toastExported'));
  }

  async function importData(file: File) {
    try {
      const text = await file.text();
      const imported = parseStateFile(text);
      dispatch({ type: 'state/replace', state: imported });
      toast(t('settings.toastImported'));
    } catch (error) {
      toast(error instanceof Error ? error.message : t('settings.toastImportFail'), 'error');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }

  function resetDemo() {
    dispatch({ type: 'state/replace', state: createSeedState(new Date(), locale) });
    setResetConfirm(false);
    toast(t('settings.toastResetDemo'), 'info');
  }

  return (
    <div className="page settings-page">
      <div className="settings-top">
        <button type="button" className="icon-button" onClick={() => go(settingsReturn)} aria-label={t('settings.backAria')}>
          <ArrowLeft size={21} strokeWidth={2.3} />
        </button>
        <div>
          <span className="eyebrow">{t('settings.eyebrow')}</span>
          <h1>{t('settings.title')}</h1>
          <p className="page-sub">{t('settings.sub')}</p>
        </div>
      </div>

      <div className="settings-grid">
        <section className="panel settings-card settings-card--language" id="language">
          <SectionHeader
            icon={<Globe size={19} strokeWidth={2.2} />}
            title={t('settings.languageTitle')}
            note={t('settings.languageNote')}
          />
          <div className="language-choices" role="group" aria-label={t('settings.languageAria')}>
            {LOCALES.map((item) => {
              const active = locale === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`language-choice ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    setLocale(item.id);
                    toast(t('settings.languageToast', { name: item.nativeName }));
                  }}
                  aria-pressed={active}
                >
                  <span>{item.nativeName}</span>
                  {active && <Check size={14} strokeWidth={3} />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel settings-card settings-card--appearance" id="appearance">
          <SectionHeader
            icon={<Palette size={19} strokeWidth={2.2} />}
            title={t('settings.skinTitle')}
            note={t('settings.skinNote')}
          />
          <div className="skin-choices" role="group" aria-label={t('settings.skinAria')}>
            {SKINS.map((skin) => {
              const active = state.skin === skin.id;
              return (
                <button
                  key={skin.id}
                  type="button"
                  className={`skin-choice ${active ? 'is-active' : ''}`}
                  onClick={() => dispatch({ type: 'settings/skin', skin: skin.id })}
                  aria-pressed={active}
                >
                  <span className="skin-choice-colors" aria-hidden="true">
                    {skin.swatches.slice(0, 4).map((color) => (
                      <i key={color} style={{ background: color }} />
                    ))}
                  </span>
                  <span className="skin-choice-name">
                    {t(`skin.${skin.id}.name` as MessageKey)}
                    {active && <Check size={13} strokeWidth={3} />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="sticker-mode-row">
            <StickerFace emoji="🏕️" kindColor="#2FA8A0" size="sm" tilt={-5} />
            <div className="sticker-mode-copy">
              <strong>{t('settings.stickerTitle')}</strong>
              <span>{t('settings.stickerDesc')}</span>
            </div>
            <button
              type="button"
              className={`switch ${state.stickerMode ? 'is-on' : ''}`}
              role="switch"
              aria-checked={state.stickerMode}
              aria-label={t('settings.stickerTitle')}
              onClick={() => dispatch({ type: 'settings/stickers', value: !state.stickerMode })}
            >
              <span className="switch-knob" aria-hidden="true" />
              {state.stickerMode ? t('settings.on') : t('settings.off')}
            </button>
          </div>

          <details className={`custom-theme ${state.skin === 'custom' ? 'is-active' : ''}`}>
            <summary>
              <span>{t('settings.customTheme')}</span>
              <small>{t('settings.customThemeSub')}</small>
              <ChevronDown size={16} strokeWidth={2.2} className="disclosure-chevron" aria-hidden="true" />
            </summary>
            <div className="custom-theme-body">
              <div className="color-inputs">
                {(
                  [
                    { key: 'bg', labelKey: 'settings.colorBg' },
                    { key: 'primary', labelKey: 'settings.colorPrimary' },
                    { key: 'accent', labelKey: 'settings.colorAccent' },
                  ] as const
                ).map((item) => {
                  const value = customBase[item.key];
                  const label = t(item.labelKey);
                  return (
                    <label key={item.key} className="color-input">
                      <span className="field-label">{label}</span>
                      <span className="color-input-control">
                        <input
                          type="color"
                          value={value}
                          onChange={(event) =>
                            dispatch({
                              type: 'settings/custom-theme',
                              theme: { ...customBase, [item.key]: event.target.value },
                            })
                          }
                          aria-label={t('settings.colorItemAria', { label })}
                        />
                        <code>{value.toUpperCase()}</code>
                      </span>
                    </label>
                  );
                })}
              </div>
              <p className="custom-theme-hint">
                {t('settings.customThemeHint', {
                  name:
                    state.skin === 'custom'
                      ? t('settings.customTheme')
                      : t(`skin.${skinById(state.skin).id}.name` as MessageKey),
                })}
              </p>
            </div>
          </details>
        </section>

        <section className="panel settings-card" id="family">
          <SectionHeader
            icon={<Users size={19} strokeWidth={2.2} />}
            title={t('settings.familyTitle')}
            note={t('settings.familyNote')}
          />
          <label className="field">
            <span className="field-label">{t('settings.familyNameLabel')}</span>
            <input
              className="input"
              value={state.familyName}
              onChange={(event) => dispatch({ type: 'settings/family-name', name: event.target.value })}
              maxLength={24}
            />
          </label>
          <div className="member-list">
            {members.map((member) => (
              <div className="member-row" key={member.id}>
                <Avatar member={member} size="md" labeled />
                <div className="member-row-copy">
                  <strong>{member.name}</strong>
                  <span>
                    {member.role === 'parent' ? t('common.parent') : t('common.child')}
                    {member.birthday
                      ? t('settings.memberBirthday', { date: formatMonthDay(member.birthday, locale) })
                      : ''}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-button icon-button--small"
                  onClick={() => setEditingMember(member)}
                  aria-label={t('settings.editMemberAria', { name: member.name })}
                >
                  <Pencil size={16} strokeWidth={2.2} />
                </button>
              </div>
            ))}
          </div>
          <button type="button" className="button button--soft button--small add-member" onClick={() => setEditingMember('new')}>
            <Plus size={16} strokeWidth={2.6} /> {t('settings.addMember')}
          </button>
        </section>

        <section className="panel settings-card settings-card--google" id="google">
          <SectionHeader
            icon={<Link2 size={19} strokeWidth={2.2} />}
            title={t('settings.googleTitle')}
            note={t('settings.googleNote')}
          />

          <div className="google-form-row">
            <label className="field">
              <span className="field-label">{t('settings.googleTargetLabel')}</span>
              <span className="select-wrap">
                <select
                  className="input"
                  value={targetGoogleMemberId}
                  onChange={(event) => {
                    const id = event.target.value;
                    setGoogleMemberId(id);
                    setCalendarId(state.google.calendars[id] ?? 'primary');
                    setDisconnectConfirm(false);
                  }}
                >
                  {parentMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} strokeWidth={2.2} aria-hidden="true" />
              </span>
            </label>
            <label className="field">
              <span className="field-label">{t('settings.googleCalendarIdLabel')}</span>
              <input
                className="input"
                value={calendarId}
                onChange={(event) => setCalendarId(event.target.value)}
                onBlur={() => {
                  if (!targetGoogleMemberId) return;
                  dispatch({
                    type: 'settings/google',
                    patch: {
                      calendars: {
                        ...state.google.calendars,
                        [targetGoogleMemberId]: calendarId.trim() || 'primary',
                      },
                    },
                  });
                }}
                placeholder="primary"
                spellCheck={false}
              />
            </label>
          </div>

          {activeGoogleAccount ? (
            <div className="google-account-card">
              <div className="google-account-main">
                {activeGoogleAccount.picture ? (
                  <img
                    className="google-avatar"
                    src={activeGoogleAccount.picture}
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <span className="google-avatar google-avatar--fallback" aria-hidden="true">
                    {(activeGoogleAccount.name || activeGoogleAccount.email).slice(0, 1).toUpperCase()}
                  </span>
                )}
                <div className="google-account-copy">
                  <strong>{activeGoogleAccount.name || t('settings.googleAccountFallback')}</strong>
                  <span>{activeGoogleAccount.email}</span>
                </div>
                <span className="google-account-badge">{t('settings.googleSignedBadge')}</span>
              </div>
              <p className="google-account-meta">
                {t('settings.googleSyncingLabel', {
                  name: selectedGoogleMember?.name ?? t('common.parent'),
                  calId: calendarId.trim() || 'primary',
                  time:
                    activeBusyMeta?.updatedAt || state.google.lastSyncAt
                      ? ` · ${new Date(activeBusyMeta?.updatedAt || state.google.lastSyncAt || '').toLocaleString(bcp47, {
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}`
                      : '',
                })}
              </p>
              <div className="google-account-actions">
                <button
                  type="button"
                  className="button button--soft button--small"
                  onClick={() => connectGoogle('refresh')}
                  disabled={syncing}
                >
                  <RefreshCw size={15} strokeWidth={2.4} className={syncing ? 'is-spinning' : ''} />
                  {syncing ? t('together.syncing') : t('settings.googleRefresh')}
                </button>
                <button
                  type="button"
                  className="button button--ghost button--small"
                  onClick={() => connectGoogle('login')}
                  disabled={syncing}
                >
                  <LogIn size={15} strokeWidth={2.4} /> {t('settings.googleSwitchAccount')}
                </button>
                {disconnectConfirm ? (
                  <span className="inline-confirm">
                    {t('settings.googleDisconnectWarn')}
                    <button type="button" className="text-button text-button--danger" onClick={disconnectGoogle}>
                      {t('settings.googleSignOutAction')}
                    </button>
                    <button type="button" className="text-button" onClick={() => setDisconnectConfirm(false)}>
                      {t('common.cancel')}
                    </button>
                  </span>
                ) : (
                  <button
                    type="button"
                    className="text-button text-button--danger"
                    onClick={() => setDisconnectConfirm(true)}
                  >
                    <LogOut size={14} strokeWidth={2.3} /> {t('settings.googleSignOut')}
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="google-login-card">
              <div className="google-login-head">
                <span className="google-g" aria-hidden="true">G</span>
                <div>
                  <strong>{t('settings.googleLoginTitle')}</strong>
                  <span>
                    {t('settings.googleLoginDesc', { name: selectedGoogleMember?.name ?? t('common.parent') })}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className="button button--primary google-login-button"
                onClick={() => connectGoogle('login')}
                disabled={syncing || isNative}
              >
                {syncing ? (
                  <RefreshCw size={16} className="is-spinning" />
                ) : (
                  <LogIn size={16} strokeWidth={2.4} />
                )}
                {syncing
                  ? t('settings.googleWaitBtn')
                  : isNative
                    ? t('settings.googleNativeBtn')
                    : t('settings.googleLoginBtn')}
              </button>
              {!configuredClientId && (
                <p className="google-hint">
                  <strong>{t('settings.googleNeedClientHintPrefix')}</strong>
                  {t('settings.googleNeedClientHintBody')}
                  <code>VITE_GOOGLE_CLIENT_ID</code>
                  {t('settings.googleNeedClientHintSuffix')}
                </p>
              )}
              {connectedGoogleMember && connectedGoogleMember.id !== targetGoogleMemberId && (
                <p className="google-hint">
                  {t('settings.googleSwitchHint', {
                    prev: connectedGoogleMember.name,
                    next: selectedGoogleMember?.name ?? t('common.parent'),
                  })}
                </p>
              )}
            </div>
          )}

          {isNative && (
            <p className="privacy-line">
              <ShieldCheck size={14} strokeWidth={2.2} />
              {t('settings.googleNativeNote')}
            </p>
          )}

          <div className="google-status-list">
            {googleStatus.map(({ member, synced, meta }) => (
              <div className="google-status" key={member.id}>
                <Avatar member={member} size="xs" />
                <span>{member.name}</span>
                <em className={synced ? 'is-on' : ''}>
                  {synced
                    ? t('settings.googleSyncedAt', {
                        date: meta ? new Date(meta.updatedAt).toLocaleDateString(bcp47) : '',
                      })
                    : t('settings.googleNotSynced')}
                </em>
              </div>
            ))}
          </div>

          <details className="help-details" ref={googleConfigRef}>
            <summary>{t('settings.googleConfigSummary')}</summary>
            <p className="settings-note">{t('settings.googleConfigP1')}</p>
            <p className="settings-note">
              {t('settings.googleConfigP2')}{' '}
              <a
                className="text-button"
                href="https://github.com/lulgabc/PeleMele/blob/main/docs/GOOGLE_SETUP.md"
                target="_blank"
                rel="noreferrer"
              >
                {t('settings.googleConfigGuide')} <ExternalLink size={13} strokeWidth={2.3} />
              </a>
            </p>
            <label className="field">
              <span className="field-label">{t('settings.googleClientIdLabel')}</span>
              <input
                className="input"
                value={state.google.clientId}
                onChange={(event) =>
                  dispatch({ type: 'settings/google', patch: { clientId: event.target.value } })
                }
                placeholder="1234567890-xxxx.apps.googleusercontent.com"
                spellCheck={false}
                autoComplete="off"
              />
            </label>
            {DEFAULT_GOOGLE_CLIENT_ID && (
              <p className="google-hint">{t('settings.googleEnvOverride')}</p>
            )}
            <ol>
              <li>{t('settings.googleStep1')}</li>
              <li>{t('settings.googleStep2')}</li>
              <li>{t('settings.googleStep3')}</li>
              <li>{t('settings.googleStep4')}</li>
              <li>{t('settings.googleStep5')}</li>
            </ol>
            <a
              className="text-button"
              href="https://console.cloud.google.com/apis/credentials"
              target="_blank"
              rel="noreferrer"
            >
              {t('settings.googleOpenConsole')} <ExternalLink size={14} strokeWidth={2.3} />
            </a>
          </details>
          <p className="privacy-line">
            <ShieldCheck size={14} strokeWidth={2.2} />
            {t('settings.googlePrivacy')}
          </p>
        </section>

        <SyncSettings />

        <section className="panel settings-card" id="data">
          <SectionHeader
            icon={<Info size={19} strokeWidth={2.2} />}
            title={t('settings.dataTitle')}
            note={t('settings.dataNote')}
          />
          <div className="data-actions">
            <button type="button" className="button button--soft" onClick={exportData}>
              <Download size={16} strokeWidth={2.4} /> {t('settings.exportBackup')}
            </button>
            <button type="button" className="button button--soft" onClick={() => fileInputRef.current?.click()}>
              <Upload size={16} strokeWidth={2.4} /> {t('settings.importBackup')}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="visually-hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void importData(file);
              }}
            />
          </div>
          <p className="settings-note">{t('settings.dataBackupNote')}</p>
          <div className="reset-row">
            {resetConfirm ? (
              <span className="inline-confirm">
                {t('settings.resetConfirm')}
                <button type="button" className="text-button text-button--danger" onClick={resetDemo}>
                  {t('settings.resetAction')}
                </button>
                <button type="button" className="text-button" onClick={() => setResetConfirm(false)}>
                  {t('common.cancel')}
                </button>
              </span>
            ) : (
              <button type="button" className="text-button text-button--danger" onClick={() => setResetConfirm(true)}>
                <Trash2 size={14} strokeWidth={2.3} /> {t('settings.resetTrigger')}
              </button>
            )}
          </div>
        </section>

        <section className="panel settings-card settings-card--about" id="about">
          <BrandLockup compact />
          <p>{t('settings.aboutDesc')}</p>
          <p className="settings-note">{t('settings.aboutInstall')}</p>
          <div className="about-meta">
            <span>v0.1.0</span>
            <span>·</span>
            <span>{t('settings.aboutAudience')}</span>
            <span>·</span>
            <span>Made with warm colors</span>
          </div>
        </section>
      </div>

      {editingMember && (
        <MemberEditor
          key={editingMember === 'new' ? 'new' : editingMember.id}
          member={editingMember === 'new' ? null : editingMember}
          canDelete={
            editingMember !== 'new' &&
            (editingMember.role !== 'parent' || parentMembers.length > 1)
          }
          onClose={() => setEditingMember(null)}
          onSave={saveMember}
          onDelete={deleteMember}
        />
      )}
    </div>
  );
}

function SectionHeader({
  icon,
  title,
  note,
}: {
  icon: ReactNode;
  title: string;
  note: string;
}) {
  return (
    <div className="settings-section-head">
      <span className="settings-icon" aria-hidden="true">{icon}</span>
      <div>
        <h2>{title}</h2>
        <p>{note}</p>
      </div>
    </div>
  );
}
