import { useState, useEffect } from 'react';
import { api } from '../../api/client';
import styles from './Stats.module.css';

interface StatsData {
  totalMonth: number;
  totalQuarter: number;
  totalYear: number;
  upcomingPayments: {
    id: number;
    name: string;
    emoji: string;
    price: number;
    daysUntil: number;
    billingDay: number;
  }[];
  byCategory: {
    categoryName: string;
    emoji: string;
    total: number;
    count: number;
  }[];
}

type Period = 'month' | 'quarter' | 'year';

export const Stats = () => {
  const [stats, setStats] = useState<StatsData | null>(null);
  const [period, setPeriod] = useState<Period>('month');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadStats = async () => {
      try {
        const data = await api.get('/stats');
        setStats(data);
      } catch (error) {
        console.error('Ошибка загрузки статистики:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, []);

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <span className={styles.spinner}>⏳</span>
        <p>Загрузка...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className={styles.container}>
        <p className={styles.empty}>Не удалось загрузить статистику</p>
      </div>
    );
  }

  const getTotalByPeriod = () => {
    switch (period) {
      case 'month': return stats.totalMonth;
      case 'quarter': return stats.totalQuarter;
      case 'year': return stats.totalYear;
    }
  };

  const periodLabels: Record<Period, string> = {
    month: 'месяц',
    quarter: 'квартал',
    year: 'год',
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.title}>Статистика</h1>

      <div className={styles.periodSelector}>
        {(['month', 'quarter', 'year'] as Period[]).map(p => (
          <button
            key={p}
            className={`${styles.periodBtn} ${period === p ? styles.active : ''}`}
            onClick={() => setPeriod(p)}
          >
            {p === 'month' ? 'Месяц' : p === 'quarter' ? 'Квартал' : 'Год'}
          </button>
        ))}
      </div>

      <div className={styles.totalCard}>
        <span className={styles.totalLabel}>Расходы за {periodLabels[period]}</span>
        <span className={styles.totalValue}>
          {getTotalByPeriod().toLocaleString('ru-RU')} ₽
        </span>
      </div>

      {stats.upcomingPayments.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Ближайшие платежи</h2>
          <div className={styles.upcoming}>
            {stats.upcomingPayments.slice(0, 5).map(payment => (
              <div key={payment.id} className={styles.upcomingItem}>
                <span className={styles.upcomingEmoji}>{payment.emoji}</span>
                <div className={styles.upcomingInfo}>
                  <span className={styles.upcomingName}>{payment.name}</span>
                  <span className={styles.upcomingDate}>
                    {payment.daysUntil === 0
                      ? 'Сегодня'
                      : payment.daysUntil === 1
                      ? 'Завтра'
                      : `Через ${payment.daysUntil} дн.`}
                  </span>
                </div>
                <span className={styles.upcomingPrice}>
                  {payment.price.toLocaleString('ru-RU')} ₽
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {stats.byCategory.length > 0 && (
        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>По категориям</h2>
          <div className={styles.categories}>
            {stats.byCategory.map((cat, index) => (
              <div key={index} className={styles.categoryItem}>
                <div className={styles.categoryHeader}>
                  <span className={styles.categoryEmoji}>{cat.emoji}</span>
                  <span className={styles.categoryName}>{cat.categoryName}</span>
                  <span className={styles.categoryCount}>{cat.count} шт.</span>
                </div>
                <div className={styles.categoryBar}>
                  <div
                    className={styles.categoryFill}
                    style={{
                      width: `${(cat.total / stats.totalMonth) * 100}%`,
                    }}
                  />
                </div>
                <span className={styles.categoryTotal}>
                  {cat.total.toLocaleString('ru-RU')} ₽/мес
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
