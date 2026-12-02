import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useI18n } from '../lib/i18n';
import type { Member, MemberRole } from '../lib/types';
import { uid } from '../lib/dates';
import { Avatar } from './Avatar';
import { Sheet } from './Sheet';

const COLORS = ['#FF6B57', '#20AE96', '#F0A93C', '#9B7BF0', '#4C9BE8', '#EF5C9A', '#7D9B4E', '#C77B4A'];
const EMOJIS = ['🦊', '🐰', '🐯', '🐣', '🐻', '🐼', '🐨', '🐸', '🦄', '🐳', '🦁', '🐙'];

export function MemberEditor({
  member,
  canDelete,
  onClose,
  onSave,
  onDelete,
}: {
  member: Member | null;
  canDelete: boolean;
  onClose: () => void;
  onSave: (member: Member) => void;
  onDelete: (member: Member) => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(member?.name ?? '');
  const [role, setRole] = useState<MemberRole>(member?.role ?? 'child');
  const [emoji, setEmoji] = useState(member?.emoji ?? '🐻');
  const [color, setColor] = useState(member?.color ?? COLORS[0]!);
  const [birthday, setBirthday] = useState(member?.birthday ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const preview: Member = {
    id: member?.id ?? 'preview',
    name: name || t('member.newPreview'),
    role,
    color,
    emoji,
    birthday: birthday || undefined,
    updatedAt: new Date().toISOString(),
  };

  const save = () => {
    if (!name.trim()) return;
    onSave({
      ...preview,
      name: name.trim(),
      id: member?.id ?? uid('m'),
      updatedAt: member?.updatedAt ?? new Date().toISOString(),
    });
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={member ? t('member.editTitle', { name: member.name }) : t('member.addTitle')}
      eyebrow={t('member.eyebrow')}
      size="sm"
      footer={
        <div className="footer-split">
          {member ? (
            canDelete ? (
              confirmDelete ? (
                <div className="inline-confirm">
                  <span>{t('member.confirmRemove')}</span>
                  <button type="button" className="text-button text-button--danger" onClick={() => onDelete(member)}>
                    {t('common.remove')}
                  </button>
                  <button type="button" className="text-button" onClick={() => setConfirmDelete(false)}>
                    {t('common.cancel')}
                  </button>
                </div>
              ) : (
                <button type="button" className="text-button text-button--danger" onClick={() => setConfirmDelete(true)}>
                  <Trash2 size={15} strokeWidth={2.3} /> {t('common.remove')}
                </button>
              )
            ) : (
              <span className="hint-text">{t('member.keepOneParent')}</span>
            )
          ) : (
            <span />
          )}
          <button type="button" className="button button--primary" onClick={save} disabled={!name.trim()}>
            {t('common.save')}
          </button>
        </div>
      }
    >
      <div className="member-preview">
        <Avatar member={preview} size="xl" labeled />
        <div>
          <strong>{preview.name}</strong>
          <span>
            {t('member.previewDesc', {
              role: role === 'parent' ? t('common.parent') : t('common.child'),
            })}
          </span>
        </div>
      </div>

      <label className="field">
        <span className="field-label">{t('member.nameLabel')}</span>
        <input
          className="input"
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder={t('member.namePlaceholder')}
          maxLength={20}
          data-autofocus
        />
      </label>

      <div className="field">
        <span className="field-label">{t('member.roleLabel')}</span>
        <div className="segmented">
          {(['parent', 'child'] as const).map((value) => (
            <button
              key={value}
              type="button"
              className={role === value ? 'is-active' : ''}
              onClick={() => setRole(value)}
              aria-pressed={role === value}
            >
              {value === 'parent' ? t('common.parent') : t('common.child')}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">{t('member.avatarLabel')}</span>
        <div className="emoji-grid" role="group" aria-label={t('member.avatarAria')}>
          {EMOJIS.map((value) => (
            <button
              key={value}
              type="button"
              className={`emoji-option ${emoji === value ? 'is-active' : ''}`}
              onClick={() => setEmoji(value)}
              aria-pressed={emoji === value}
              aria-label={value}
            >
              {value}
            </button>
          ))}
        </div>
      </div>

      <div className="field">
        <span className="field-label">{t('member.colorLabel')}</span>
        <div className="color-row" role="group" aria-label={t('member.colorAria')}>
          {COLORS.map((value) => (
            <button
              key={value}
              type="button"
              className={`color-dot ${color === value ? 'is-active' : ''}`}
              style={{ background: value }}
              onClick={() => setColor(value)}
              aria-pressed={color === value}
              aria-label={t('member.colorItemAria', { color: value })}
            />
          ))}
        </div>
      </div>

      <label className="field">
        <span className="field-label">{t('member.birthdayLabel')}</span>
        <input
          className="input"
          type="date"
          value={birthday}
          onChange={(event) => setBirthday(event.target.value)}
        />
      </label>
    </Sheet>
  );
}
