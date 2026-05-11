import { useState, useEffect } from 'react';
import { api } from '../../api/client';
import { Button, Modal, Input } from '../UI';
import styles from './Shared.module.css';

interface SharedSubscription {
  id: number;
  subscriptionName: string;
  subscriptionEmoji: string;
  fullPrice: number;
  pricePerMember: number;
  maxMembers: number;
  currentMembers: number;
  description: string;
  owner: {
    name: string;
    emoji: string;
    telegram?: string;
    vk?: string;
  };
  createdAt: string;
}

interface MySharedSubscription {
  id: number;
  subscriptionId: number;
  subscriptionName: string;
  subscriptionEmoji: string;
  fullPrice: number;
  pricePerMember: number;
  maxMembers: number;
  description: string;
  isActive: boolean;
  members: Array<{
    id: number;
    userId: number;
    status: 'pending' | 'approved' | 'rejected';
    userName: string;
    userEmoji: string;
    telegram?: string;
  }>;
  createdAt: string;
}

interface Subscription {
  id: number;
  name: string;
  emoji: string;
  price: number;
}

export const Shared = () => {
  const [tab, setTab] = useState<'available' | 'my'>('available');
  const [available, setAvailable] = useState<SharedSubscription[]>([]);
  const [myShared, setMyShared] = useState<MySharedSubscription[]>([]);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedShare, setSelectedShare] = useState<SharedSubscription | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [createForm, setCreateForm] = useState({
    subscriptionId: '',
    maxMembers: '4',
    pricePerMember: '',
    description: '',
  });

  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAvailable = async () => {
    try {
      const data = await api.get('/shared/available');
      setAvailable(data.shared);
    } catch (error) {
      console.error('Ошибка загрузки:', error);
    }
  };

  const loadMyShared = async () => {
    try {
      const data = await api.get('/shared/my');
      setMyShared(data.shared);
    } catch (error) {
      console.error('Ошибка загрузки моих:', error);
    }
  };

  const loadSubscriptions = async () => {
    try {
      const data = await api.get('/subscriptions');
      setSubscriptions(data.subscriptions);
    } catch (error) {
      console.error('Ошибка загрузки подписок:', error);
    }
  };

  const loadData = async () => {
    setIsLoading(true);
    await Promise.all([loadAvailable(), loadMyShared(), loadSubscriptions()]);
    setIsLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleJoin = async (id: number) => {
    try {
      await api.post(`/shared/${id}/join`, {});
      setMessage({ type: 'success', text: 'Заявка отправлена! Владелец рассмотрит её.' });
      setSelectedShare(null);
      loadAvailable();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка',
      });
    }
  };

  const handleCreate = async () => {
    try {
      if (!createForm.subscriptionId || !createForm.pricePerMember) {
        setMessage({ type: 'error', text: 'Заполните обязательные поля' });
        return;
      }

      await api.post('/shared', {
        subscriptionId: parseInt(createForm.subscriptionId),
        maxMembers: parseInt(createForm.maxMembers),
        pricePerMember: parseFloat(createForm.pricePerMember),
        description: createForm.description,
      });

      setMessage({ type: 'success', text: 'Совместная подписка создана' });
      setShowCreateModal(false);
      setCreateForm({ subscriptionId: '', maxMembers: '4', pricePerMember: '', description: '' });
      loadMyShared();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка создания',
      });
    }
  };

  const handleUpdateMember = async (memberId: number, status: 'approved' | 'rejected') => {
    try {
      await api.put(`/shared/members/${memberId}`, { status });
      setMessage({
        type: 'success',
        text: status === 'approved' ? 'Заявка одобрена' : 'Заявка отклонена',
      });
      loadMyShared();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка',
      });
    }
  };

  const handleDeleteShared = async (id: number) => {
    if (!confirm('Удалить совместную подписку?')) return;

    try {
      await api.delete(`/shared/${id}`);
      setMessage({ type: 'success', text: 'Совместная подписка удалена' });
      loadMyShared();
    } catch (err) {
      setMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Ошибка удаления',
      });
    }
  };

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <span>⏳</span>
        <p>Загрузка...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Совместные подписки</h1>
      <p className={styles.subtitle}>
        Найдите людей для совместной оплаты подписок и экономьте
      </p>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${tab === 'available' ? styles.active : ''}`}
          onClick={() => setTab('available')}
        >
          Доступные
        </button>
        <button
          className={`${styles.tab} ${tab === 'my' ? styles.active : ''}`}
          onClick={() => setTab('my')}
        >
          Мои
        </button>
      </div>

      {message && (
        <div className={`${styles.message} ${styles[message.type]}`}>
          {message.text}
        </div>
      )}

      {tab === 'available' ? (
        <>
          {available.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyEmoji}>🤷</span>
              <p>Пока нет доступных совместных подписок</p>
              <p className={styles.emptyHint}>
                Включите «Ищу людей для совместных подписок» в настройках, чтобы другие могли вас найти
              </p>
            </div>
          ) : (
            <div className={styles.grid}>
              {available.map(share => (
                <div key={share.id} className={styles.card}>
                  <div className={styles.cardHeader}>
                    <span className={styles.emoji}>{share.subscriptionEmoji}</span>
                    <div className={styles.cardTitle}>
                      <h3>{share.subscriptionName}</h3>
                      <p className={styles.owner}>
                        {share.owner.emoji} {share.owner.name}
                      </p>
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.priceRow}>
                      <span className={styles.priceLabel}>Цена за место</span>
                      <span className={styles.price}>{share.pricePerMember} ₽/мес</span>
                    </div>
                    <div className={styles.priceRow}>
                      <span className={styles.priceLabel}>Полная цена</span>
                      <span className={styles.fullPrice}>{share.fullPrice} ₽/мес</span>
                    </div>
                    <div className={styles.slots}>
                      <span>👥 {share.currentMembers} / {share.maxMembers} мест</span>
                    </div>
                    {share.description && (
                      <p className={styles.description}>{share.description}</p>
                    )}
                  </div>

                  <Button
                    fullWidth
                    onClick={() => setSelectedShare(share)}
                    disabled={share.currentMembers >= share.maxMembers}
                  >
                    {share.currentMembers >= share.maxMembers ? 'Мест нет' : 'Присоединиться'}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.header}>
            <div></div>
            <Button onClick={() => setShowCreateModal(true)}>
              ➕ Создать
            </Button>
          </div>

          {myShared.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyEmoji}>📦</span>
              <p>У вас нет совместных подписок</p>
              <p className={styles.emptyHint}>
                Создайте первую, чтобы делить расходы с друзьями
              </p>
            </div>
          ) : (
            <div className={styles.grid}>
              {myShared.map(share => (
                <div key={share.id} className={styles.myCard}>
                  <div className={styles.myCardHeader}>
                    <div className={styles.cardHeader}>
                      <span className={styles.emoji}>{share.subscriptionEmoji}</span>
                      <div className={styles.cardTitle}>
                        <h3>{share.subscriptionName}</h3>
                      </div>
                    </div>
                    <div className={styles.myCardActions}>
                      <button
                        className={styles.iconButton}
                        onClick={() => handleDeleteShared(share.id)}
                        title="Удалить"
                      >
                        🗑️
                      </button>
                    </div>
                  </div>

                  <div className={styles.cardBody}>
                    <div className={styles.priceRow}>
                      <span className={styles.priceLabel}>Цена за место</span>
                      <span className={styles.price}>{share.pricePerMember} ₽/мес</span>
                    </div>
                    <div className={styles.priceRow}>
                      <span className={styles.priceLabel}>Макс. участников</span>
                      <span>{share.maxMembers}</span>
                    </div>
                    {share.description && (
                      <p className={styles.description}>{share.description}</p>
                    )}
                  </div>

                  {share.members && share.members.length > 0 && (
                    <div className={styles.members}>
                      <h4>Участники ({share.members.length})</h4>
                      <div className={styles.membersList}>
                        {share.members.map(member => (
                          <div key={member.id} className={styles.member}>
                            <div className={styles.memberInfo}>
                              <span>{member.userEmoji} {member.userName}</span>
                              {member.telegram && (
                                <a
                                  href={`https://t.me/${member.telegram.replace('@', '')}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                >
                                  TG
                                </a>
                              )}
                            </div>
                            {member.status === 'pending' ? (
                              <div className={styles.memberActions}>
                                <button
                                  className={styles.approve}
                                  onClick={() => handleUpdateMember(member.id, 'approved')}
                                >
                                  ✓
                                </button>
                                <button
                                  className={styles.reject}
                                  onClick={() => handleUpdateMember(member.id, 'rejected')}
                                >
                                  ✗
                                </button>
                              </div>
                            ) : (
                              <span className={`${styles.statusBadge} ${styles[member.status]}`}>
                                {member.status === 'approved' ? 'Одобрен' : 'Отклонён'}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Модалка присоединения */}
      <Modal
        isOpen={!!selectedShare}
        onClose={() => setSelectedShare(null)}
        title="Присоединиться к подписке"
      >
        {selectedShare && (
          <div className={styles.joinModal}>
            <div className={styles.joinInfo}>
              <span className={styles.joinEmoji}>{selectedShare.subscriptionEmoji}</span>
              <h3>{selectedShare.subscriptionName}</h3>
              <p className={styles.joinPrice}>{selectedShare.pricePerMember} ₽/мес</p>
            </div>

            <div className={styles.ownerInfo}>
              <h4>Владелец</h4>
              <p>{selectedShare.owner.emoji} {selectedShare.owner.name}</p>
              {selectedShare.owner.telegram && (
                <a href={`https://t.me/${selectedShare.owner.telegram.replace('@', '')}`} target="_blank" rel="noopener noreferrer">
                  📱 Telegram: {selectedShare.owner.telegram}
                </a>
              )}
              {selectedShare.owner.vk && (
                <a href={`https://${selectedShare.owner.vk}`} target="_blank" rel="noopener noreferrer">
                  💬 VK: {selectedShare.owner.vk}
                </a>
              )}
            </div>

            <p className={styles.joinNote}>
              После отправки заявки владелец сможет связаться с вами через указанные контакты.
              Убедитесь, что заполнили Telegram или VK в настройках профиля.
            </p>

            <div className={styles.joinButtons}>
              <Button variant="secondary" onClick={() => setSelectedShare(null)}>
                Отмена
              </Button>
              <Button onClick={() => handleJoin(selectedShare.id)}>
                Отправить заявку
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Модалка создания */}
      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Создать совместную подписку"
      >
        <div className={styles.createForm}>
          <div className={styles.selectWrapper}>
            <label>Выберите подписку *</label>
            <select
              value={createForm.subscriptionId}
              onChange={e => setCreateForm({ ...createForm, subscriptionId: e.target.value })}
            >
              <option value="">-- Выберите --</option>
              {subscriptions.map(sub => (
                <option key={sub.id} value={sub.id}>
                  {sub.emoji} {sub.name} ({sub.price} ₽)
                </option>
              ))}
            </select>
          </div>

          <Input
            label="Цена за место (₽/мес) *"
            type="number"
            value={createForm.pricePerMember}
            onChange={e => setCreateForm({ ...createForm, pricePerMember: e.target.value })}
            placeholder="Например: 150"
          />

          <Input
            label="Макс. участников"
            type="number"
            value={createForm.maxMembers}
            onChange={e => setCreateForm({ ...createForm, maxMembers: e.target.value })}
            min="2"
            max="10"
          />

          <div className={styles.selectWrapper}>
            <label>Описание (опционально)</label>
            <textarea
              className={styles.textarea}
              value={createForm.description}
              onChange={e => setCreateForm({ ...createForm, description: e.target.value })}
              placeholder="Расскажите об условиях..."
              rows={3}
            />
          </div>

          <div className={styles.joinButtons}>
            <Button variant="secondary" onClick={() => setShowCreateModal(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreate}>
              Создать
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
