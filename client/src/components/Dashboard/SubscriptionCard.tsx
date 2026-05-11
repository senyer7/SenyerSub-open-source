import { useState } from 'react';
import { Subscription } from './Dashboard';
import { Button, Modal } from '../UI';
import styles from './SubscriptionCard.module.css';

interface SubscriptionCardProps {
  subscription: Subscription;
  onDelete: () => void;
  onUpdate: () => void;
}

const getDaysUntilPayment = (billingDay: number): number => {
  const today = new Date();
  const currentDay = today.getDate();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();

  let paymentDate: Date;

  if (billingDay >= currentDay) {
    paymentDate = new Date(currentYear, currentMonth, billingDay);
  } else {
    paymentDate = new Date(currentYear, currentMonth + 1, billingDay);
  }

  const diffTime = paymentDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const SubscriptionCard = ({ subscription, onDelete }: SubscriptionCardProps) => {
  const [showConfirm, setShowConfirm] = useState(false);
  const daysUntil = getDaysUntilPayment(subscription.billingDay);

  const getUrgencyClass = () => {
    if (daysUntil <= 3) return styles.urgent;
    if (daysUntil <= 7) return styles.soon;
    return '';
  };

  return (
    <>
      <div className={`${styles.card} ${getUrgencyClass()}`}>
        <div className={styles.emoji}>{subscription.emoji}</div>
        <div className={styles.info}>
          <h3 className={styles.name}>{subscription.name}</h3>
          <p className={styles.date}>
            {daysUntil === 0 ? 'Сегодня' : daysUntil === 1 ? 'Завтра' : `Через ${daysUntil} дн.`}
            {' · '}
            {subscription.billingDay} числа
          </p>
        </div>
        <div className={styles.price}>
          {subscription.price.toLocaleString('ru-RU')} ₽
        </div>
        <button
          className={styles.delete}
          onClick={() => setShowConfirm(true)}
          title="Удалить"
        >
          ×
        </button>
      </div>

      <Modal
        isOpen={showConfirm}
        onClose={() => setShowConfirm(false)}
        title="Удалить подписку?"
      >
        <div className={styles.confirm}>
          <p>
            Вы уверены, что хотите удалить подписку{' '}
            <strong>{subscription.emoji} {subscription.name}</strong>?
          </p>
          <div className={styles.confirmButtons}>
            <Button variant="secondary" onClick={() => setShowConfirm(false)}>
              Отмена
            </Button>
            <Button variant="danger" onClick={() => { onDelete(); setShowConfirm(false); }}>
              Удалить
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
};
