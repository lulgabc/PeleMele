import { useState } from 'react';
import { Cloud, KeyRound, RefreshCw, Server, Sparkles } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import { loadSyncConfig, saveSyncConfig, syncNow, validateSyncConfig } from '../lib/sync';
import type { SyncConfig } from '../lib/sync';
import { useFamily } from '../state/FamilyContext';
import { useUI } from '../state/UIContext';

function randomCode(length = 4): string {
  const alphabet = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => alphabet[byte % alphabet.length]).join('');
}

export function SyncSettings() {
  const { state, dispatch } = useFamily();
  const { toast } = useUI();
  const { bcp47, t } = useI18n();
  const [config, setConfig] = useState<SyncConfig>(() => loadSyncConfig());
  const [busy, setBusy] = useState(false);
  const [showKey, setShowKey] = useState(false);

  const patch = (values: Partial<SyncConfig>) => setConfig((current) => ({ ...current, ...values }));

  const generate = () => {
    const next: SyncConfig = {
      ...config,
      url: config.url || 'http://localhost:8787',
      room: `family-${randomCode(5)}`,
      key: `${randomCode(4)}-${randomCode(4)}-${randomCode(4)}`,
    };
    setConfig(next);
    toast(t('sync.toastGenerated'), 'info');
  };

  const connect = async () => {
    const next: SyncConfig = { ...config, enabled: true, url: config.url.trim(), room: config.room.trim(), key: config.key.trim() };
    const validation = validateSyncConfig(next);
    if (validation) {
      toast(validation, 'error');
      return;
    }
    setBusy(true);
    try {
      saveSyncConfig(next);
      const result = await syncNow(next, state);
      const saved = { ...next, lastSyncAt: new Date().toISOString(), revision: result.revision };
      saveSyncConfig(saved);
      setConfig(saved);
      dispatch({ type: 'state/merge', state: result.state });
      toast(result.created ? t('sync.toastCreated') : t('sync.toastSynced'));
    } catch (error) {
      toast(error instanceof Error ? error.message : t('sync.toastSyncFail'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const disconnect = () => {
    const next = { ...config, enabled: false };
    saveSyncConfig(next);
    setConfig(next);
    toast(t('sync.toastDisabled'), 'info');
  };

  return (
    <section className="panel settings-card settings-card--sync" id="sync">
      <div className="settings-section-head">
        <span className="settings-icon" aria-hidden="true">
          <Cloud size={19} strokeWidth={2.2} />
        </span>
        <div>
          <h2>{t('sync.title')}</h2>
          <p>{t('sync.sub')}</p>
        </div>
        <span className={`sync-pill ${config.enabled ? 'is-on' : ''}`}>
          {config.enabled ? t('sync.statusOn') : t('sync.statusOff')}
        </span>
      </div>

      <div className="sync-form">
        {state.isSample && (
          <p className="sync-sample-note">
            {t('sync.sampleNote', { familyName: state.familyName })}
          </p>
        )}
        <label className="field sync-url">
          <span className="field-label">{t('sync.urlLabel')}</span>
          <input
            className="input"
            value={config.url}
            onChange={(event) => patch({ url: event.target.value })}
            placeholder="http://192.168.1.20:8787"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span className="field-label">{t('sync.roomLabel')}</span>
          <input
            className="input"
            value={config.room}
            onChange={(event) => patch({ room: event.target.value })}
            placeholder="family-abcde"
            spellCheck={false}
            autoComplete="off"
          />
        </label>
        <label className="field">
          <span className="field-label">{t('sync.keyLabel')}</span>
          <span className="secret-wrap">
            <input
              className="input"
              type={showKey ? 'text' : 'password'}
              value={config.key}
              onChange={(event) => patch({ key: event.target.value })}
              placeholder={t('sync.keyPlaceholder')}
              spellCheck={false}
              autoComplete="new-password"
            />
            <button type="button" className="text-button secret-toggle" onClick={() => setShowKey((value) => !value)}>
              {showKey ? t('sync.hideKey') : t('sync.showKey')}
            </button>
          </span>
        </label>
      </div>

      <div className="sync-actions">
        <button type="button" className="button button--ghost button--small" onClick={generate}>
          <Sparkles size={15} strokeWidth={2.4} /> {t('sync.generate')}
        </button>
        <button type="button" className="button button--primary button--small" onClick={connect} disabled={busy}>
          {busy ? <RefreshCw size={15} className="is-spinning" /> : <Cloud size={15} strokeWidth={2.4} />}
          {busy ? t('sync.syncing') : config.enabled ? t('sync.saveAndSync') : t('sync.connectAndSync')}
        </button>
        {config.enabled && (
          <button type="button" className="text-button" onClick={disconnect}>
            {t('sync.disable')}
          </button>
        )}
      </div>

      <div className="sync-status">
        <span>
          <KeyRound size={14} strokeWidth={2.2} />
          {config.lastSyncAt
            ? t('sync.lastSync', {
                time: new Date(config.lastSyncAt).toLocaleString(bcp47, {
                  month: 'numeric',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })
            : t('sync.neverSynced')}
          {typeof config.revision === 'number' ? t('sync.revision', { rev: config.revision }) : ''}
        </span>
        <span className="sync-status-note">{t('sync.autoNote')}</span>
      </div>

      <details className="help-details">
        <summary>{t('sync.helpSummary')}</summary>
        <ol>
          <li>{t('sync.helpStep1')}</li>
          <li>{t('sync.helpStep2')}</li>
          <li>{t('sync.helpStep3')}</li>
          <li>{t('sync.helpStep4')}</li>
        </ol>
        <p>
          <Server size={13} strokeWidth={2.2} /> {t('sync.helpServerNote')}
        </p>
      </details>
      <p className="privacy-line">
        <KeyRound size={14} strokeWidth={2.2} />
        {t('sync.privacyNote')}
      </p>
    </section>
  );
}
