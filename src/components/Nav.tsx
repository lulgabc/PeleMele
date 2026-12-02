import { Flower2, HeartHandshake, Plus, Settings2, Sun, Waves } from 'lucide-react';
import { useI18n, type MessageKey } from '../lib/i18n';
import { activeMembers } from '../lib/selectors';
import { useFamily } from '../state/FamilyContext';
import { useUI, type View } from '../state/UIContext';
import { AvatarStack } from './Avatar';
import { BrandLockup } from './Brand';

const NAV: Array<{ id: View; labelKey: MessageKey; icon: typeof Sun }> = [
  { id: 'today', labelKey: 'nav.today', icon: Sun },
  { id: 'week', labelKey: 'nav.week', icon: Waves },
  { id: 'month', labelKey: 'nav.month', icon: Flower2 },
  { id: 'together', labelKey: 'nav.together', icon: HeartHandshake },
];

export function TopBar() {
  const { state } = useFamily();
  const { go, view } = useUI();
  const { t } = useI18n();
  const members = activeMembers(state);

  return (
    <header className="topbar">
      <button type="button" className="brand-button" onClick={() => go('today')} aria-label={t('nav.backToday')}>
        <BrandLockup />
      </button>

      <nav className="topnav" aria-label={t('nav.mainAria')}>
        {NAV.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`topnav-item ${view === item.id ? 'is-active' : ''}`}
              onClick={() => go(item.id)}
              aria-current={view === item.id ? 'page' : undefined}
            >
              <Icon size={16} strokeWidth={2.3} />
              {t(item.labelKey)}
            </button>
          );
        })}
      </nav>

      <div className="top-meta">
        <AvatarStack members={members} size="sm" max={4} />
        <button
          type="button"
          className="icon-button settings-button"
          onClick={() => go('settings')}
          aria-label={t('nav.openSettings')}
        >
          <Settings2 size={19} strokeWidth={2.2} />
        </button>
      </div>
    </header>
  );
}

export function Dock() {
  const { view, go, openCreate, weekDay, monthAnchor } = useUI();
  const { t } = useI18n();
  if (view === 'settings') return null;

  const today = new Date();
  const addDate =
    view === 'week'
      ? weekDay
      : view === 'month'
        ? monthAnchor.getFullYear() === today.getFullYear() && monthAnchor.getMonth() === today.getMonth()
          ? today
          : new Date(monthAnchor.getFullYear(), monthAnchor.getMonth(), 1)
        : today;

  const renderItem = (item: (typeof NAV)[number]) => {
    const Icon = item.icon;
    const active = view === item.id;
    return (
      <button
        key={item.id}
        type="button"
        className={`dock-item ${active ? 'is-active' : ''}`}
        onClick={() => go(item.id)}
        aria-current={active ? 'page' : undefined}
      >
        <span className="dock-icon">
          <Icon size={21} strokeWidth={active ? 2.5 : 2.1} />
        </span>
        <span className="dock-label">{t(item.labelKey)}</span>
      </button>
    );
  };

  return (
    <nav className="dock" aria-label={t('nav.dockAria')}>
      {NAV.slice(0, 2).map(renderItem)}
      <button
        type="button"
        className="dock-add"
        onClick={() => {
          openCreate({ date: addDate });
        }}
        aria-label={t('nav.addEvent')}
      >
        <Plus size={22} strokeWidth={2.7} />
      </button>
      {NAV.slice(2).map(renderItem)}
    </nav>
  );
}
