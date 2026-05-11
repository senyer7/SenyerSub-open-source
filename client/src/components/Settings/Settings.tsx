import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../api/client';
import { Button, Input, EmojiPicker, Modal, Checkbox } from '../UI';
import { maskEmail } from '../../utils/helpers';
import styles from './Settings.module.css';

export const Settings = () => {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();

  // Основные данные
  const [name, setName] = useState(user?.name || '');
  const [emoji, setEmoji] = useState(user?.emoji || '😊');
  const [notifyDays, setNotifyDays] = useState(user?.notifyDays?.toString() || '3');

  // Профиль для совместных подписок
  const [telegram, setTelegram] = useState(user?.telegram || '');
  const [vk, setVk] = useState(user?.vk || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [isLookingForShare, setIsLookingForShare] = useState(user?.isLookingForShare || false);
  const [isPublic, setIsPublic] = useState(user?.isPublic || false);

  const [isSaving, setIsSaving] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleSave = async () => {
    setIsSaving(true);
    setMessage(null);

    try {
      const data = await api.put('/auth/profile', {
        name,
        emoji,
        notifyDays: parseInt(notifyDays),
        telegram: telegram || null,
        vk: vk || null,
        bio: bio || null,
        isLookingForShare,
        isPublic,
      });
      updateUser(data.user);
      setMessage({ type: 'success', text: 'Настройки сохранены' });
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка сохранения',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirm !== 'УДАЛИТЬ') return;

    try {
      await api.delete('/auth/account');
      logout();
      navigate('/');
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка удаления',
      });
    }
  };

  const handleExportCSV = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/export/csv', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Ошибка экспорта');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'subscriptions.csv';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setMessage({ type: 'success', text: 'CSV экспортирован' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Ошибка экспорта' });
    }
  };

  const handleExportJSON = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/export/json', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) throw new Error('Ошибка экспорта');

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'senyersub-export.json';
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setMessage({ type: 'success', text: 'JSON экспортирован' });
    } catch (err) {
      setMessage({ type: 'error', text: 'Ошибка экспорта' });
    }
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Настройки</h1>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Профиль</h2>

        <div className={styles.form}>
          <div className={styles.emojiSection}>
            <span className={styles.currentEmoji}>{emoji}</span>
            <EmojiPicker
              label="Изменить аватар"
              value={emoji}
              onChange={setEmoji}
            />
            <p className={styles.avatarHint}>
              🎨 <strong>Загрузка фото скоро будет!</strong> Пока используем эмодзи
            </p>
          </div>

          <Input
            label="Имя"
            value={name}
            onChange={e => setName(e.target.value)}
          />

          <Input
            label="Email"
            value={user?.email ? maskEmail(user.email) : ''}
            disabled
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Совместные подписки</h2>
        <p className={styles.hint}>
          Заполните профиль, чтобы другие пользователи могли с вами связаться для совместных подписок
        </p>

        <div className={styles.form}>
          <Input
            label="Telegram"
            placeholder="@username"
            value={telegram}
            onChange={e => setTelegram(e.target.value)}
          />

          <Input
            label="VK"
            placeholder="vk.com/username"
            value={vk}
            onChange={e => setVk(e.target.value)}
          />

          <div className={styles.textareaWrapper}>
            <label className={styles.label}>О себе</label>
            <textarea
              className={styles.textarea}
              placeholder="Расскажите о себе..."
              value={bio}
              onChange={e => setBio(e.target.value)}
              rows={3}
            />
          </div>

          <Checkbox
            label="Ищу людей для совместных подписок"
            checked={isLookingForShare}
            onChange={e => setIsLookingForShare(e.target.checked)}
          />

          <Checkbox
            label="Показывать мой профиль другим пользователям"
            checked={isPublic}
            onChange={e => setIsPublic(e.target.checked)}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Уведомления</h2>

        <div className={styles.form}>
          <Input
            label="Напоминать за (дней)"
            type="number"
            value={notifyDays}
            onChange={e => setNotifyDays(e.target.value)}
            min="1"
            max="30"
          />
          <p className={styles.hint}>
            Письмо придёт за указанное количество дней до даты оплаты
          </p>
        </div>
      </section>

      <section className={styles.section}>
        <h2 className={styles.sectionTitle}>Экспорт данных</h2>
        <p className={styles.hint}>
          Скачайте свои данные в удобном формате
        </p>

        <div className={styles.exportButtons}>
          <Button variant="secondary" onClick={handleExportCSV}>
            📊 Скачать CSV (Excel)
          </Button>
          <Button variant="secondary" onClick={handleExportJSON}>
            📁 Скачать JSON
          </Button>
        </div>
      </section>

      {message && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          {message.text}
        </div>
      )}

      <Button onClick={handleSave} fullWidth disabled={isSaving}>
        {isSaving ? 'Сохранение...' : 'Сохранить изменения'}
      </Button>

      {user?.plan && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Тариф</h2>
          <div className={styles.planInfo}>
            <span className={styles.planBadge}>{user.plan === 'free' ? 'Бесплатный' : user.plan}</span>
            {user.plan === 'free' && (
              <p className={styles.hint}>
                Обновитесь до Pro для безлимита подписок и дополнительных функций
              </p>
            )}
          </div>
        </section>
      )}

      <section className={styles.dangerZone}>
        <h2 className={styles.sectionTitle}>Опасная зона</h2>
        <p className={styles.dangerText}>
          Удаление аккаунта приведёт к безвозвратной потере всех данных.
          Это действие нельзя отменить.
        </p>
        <Button
          variant="danger"
          onClick={() => setShowDeleteModal(true)}
        >
          Удалить аккаунт
        </Button>
      </section>

      <Modal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteConfirm('');
        }}
        title="Удаление аккаунта"
      >
        <div className={styles.deleteModal}>
          <p>
            Все ваши данные будут удалены без возможности восстановления.
            Введите <strong>УДАЛИТЬ</strong> для подтверждения.
          </p>
          <Input
            placeholder="УДАЛИТЬ"
            value={deleteConfirm}
            onChange={e => setDeleteConfirm(e.target.value)}
          />
          <div className={styles.deleteButtons}>
            <Button
              variant="secondary"
              onClick={() => {
                setShowDeleteModal(false);
                setDeleteConfirm('');
              }}
            >
              Отмена
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteAccount}
              disabled={deleteConfirm !== 'УДАЛИТЬ'}
            >
              Удалить навсегда
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
