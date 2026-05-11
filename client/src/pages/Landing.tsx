import { Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/UI';
import styles from './Landing.module.css';

const features = [
  {
    emoji: '📱',
    title: 'Все подписки в одном месте',
    description: 'Netflix, Spotify, Яндекс.Плюс — храните информацию о всех подписках',
  },
  {
    emoji: '🔔',
    title: 'Напоминания об оплате',
    description: 'Email-уведомления за несколько дней до списания',
  },
  {
    emoji: '📊',
    title: 'Статистика расходов',
    description: 'Узнайте сколько тратите в месяц, квартал и год',
  },
  {
    emoji: '🏷️',
    title: 'Категории',
    description: 'Группируйте подписки: стриминг, музыка, софт, игры',
  },
  {
    emoji: '🌙',
    title: 'Автоматическая тема',
    description: 'Светлая днём, тёмная ночью — для ваших глаз',
  },
  {
    emoji: '🔒',
    title: 'Безопасность',
    description: 'Соответствие 152-ФЗ, шифрование данных',
  },
];

const pricing = [
  {
    name: 'Бесплатно',
    price: '0',
    period: 'навсегда',
    features: ['До 5 подписок', 'Email-напоминания', 'Базовая статистика'],
    accent: false,
  },
  {
    name: 'Pro',
    price: '99',
    period: 'в месяц',
    features: ['Безлимит подписок', 'Telegram-бот', 'Расширенная аналитика', 'Экспорт в Excel', 'Приоритетная поддержка'],
    accent: true,
  },
  {
    name: 'Семейный',
    price: '199',
    period: 'в месяц',
    features: ['До 5 аккаунтов', 'Всё из Pro', 'Общая статистика семьи', 'Совместные подписки'],
    accent: false,
  },
];

interface PublicStats {
  totalUsers: number;
  totalSubscriptions: number;
  totalMonthly: number;
}

export const Landing = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<PublicStats | null>(null);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const response = await fetch('/api/stats/public');
        if (response.ok) {
          const data = await response.json();
          setStats(data);
        }
      } catch (error) {
        console.error('Failed to load stats:', error);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className={styles.landing}>
      {/* Хедер */}
      <header className={styles.header}>
        <div className={styles.headerContent}>
          <Link to="/" className={styles.logo}>
            <img src="/logo.svg" alt="SenyerSub" className={styles.logoIcon} />
            SenyerSub
          </Link>

          <nav className={styles.nav}>
            <a href="#features" className={styles.navLink}>Возможности</a>
            <a href="#pricing" className={styles.navLink}>Тарифы</a>

            {user ? (
              <Link to="/app" className={styles.userBtn}>
                <span className={styles.userEmoji}>{user.emoji}</span>
                {user.name}
              </Link>
            ) : (
              <div className={styles.authButtons}>
                <Link to="/login">
                  <Button variant="ghost" size="sm">Войти</Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Начать</Button>
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className={styles.hero}>
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>
            Контролируйте свои{' '}
            <span className={styles.heroAccent}>подписки</span>
          </h1>
          <p className={styles.heroSubtitle}>
            Больше никаких неожиданных списаний. Знайте точно, сколько тратите на сервисы каждый месяц.
          </p>
          <div className={styles.heroCta}>
            <Link to="/register">
              <Button size="lg">Попробовать бесплатно</Button>
            </Link>
            <span className={styles.heroNote}>Без карты · 30 секунд на регистрацию</span>
          </div>

          {stats && (
            <div className={styles.heroStats}>
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>{stats.totalUsers.toLocaleString('ru-RU')}</span>
                <span className={styles.heroStatLabel}>пользователей</span>
              </div>
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>{stats.totalSubscriptions.toLocaleString('ru-RU')}</span>
                <span className={styles.heroStatLabel}>подписок</span>
              </div>
              <div className={styles.heroStat}>
                <span className={styles.heroStatValue}>
                  {stats.totalMonthly >= 1000000
                    ? `${(stats.totalMonthly / 1000000).toFixed(1)}M ₽`
                    : `${stats.totalMonthly.toLocaleString('ru-RU')} ₽`
                  }
                </span>
                <span className={styles.heroStatLabel}>отслеживается</span>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className={styles.features}>
        <div className={styles.sectionContent}>
          <h2 className={styles.sectionTitle}>Возможности</h2>
          <p className={styles.sectionSubtitle}>Всё, что нужно для контроля подписок</p>

          <div className={styles.featuresGrid}>
            {features.map((feature, index) => (
              <div key={index} className={styles.featureCard}>
                <span className={styles.featureEmoji}>{feature.emoji}</span>
                <h3 className={styles.featureTitle}>{feature.title}</h3>
                <p className={styles.featureDesc}>{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section id="pricing" className={styles.pricing}>
        <div className={styles.sectionContent}>
          <h2 className={styles.sectionTitle}>Тарифы</h2>
          <p className={styles.sectionSubtitle}>Выберите подходящий план</p>

          <div className={styles.pricingWrapper}>
            <div className={styles.comingSoonBadge}>
              <span className={styles.comingSoonIcon}>🚧</span>
              <h3 className={styles.comingSoonTitle}>В разработке</h3>
              <p className={styles.comingSoonText}>Платные тарифы скоро появятся. Пока пользуйтесь бесплатно без ограничений!</p>
            </div>

            <div className={styles.pricingGridBlurred}>
              {pricing.map((plan, index) => (
                <div key={index} className={`${styles.pricingCard} ${plan.accent ? styles.pricingAccent : ''}`}>
                  {plan.accent && <span className={styles.pricingBadge}>Популярный</span>}
                  <h3 className={styles.pricingName}>{plan.name}</h3>
                  <div className={styles.pricingPrice}>
                    <span className={styles.pricingAmount}>{plan.price}</span>
                    <span className={styles.pricingCurrency}>₽</span>
                    <span className={styles.pricingPeriod}>/{plan.period}</span>
                  </div>
                  <ul className={styles.pricingFeatures}>
                    {plan.features.map((feature, i) => (
                      <li key={i}>✓ {feature}</li>
                    ))}
                  </ul>
                  <Link to="/register">
                    <Button fullWidth variant={plan.accent ? 'primary' : 'secondary'}>
                      Выбрать
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className={styles.cta}>
        <div className={styles.ctaContent}>
          <h2 className={styles.ctaTitle}>Начните экономить уже сегодня</h2>
          <p className={styles.ctaSubtitle}>
            Присоединяйтесь к тысячам пользователей, которые контролируют свои расходы
          </p>
          <Link to="/register">
            <Button size="lg">Создать аккаунт бесплатно</Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className={styles.footer}>
        <div className={styles.footerContent}>
          <div className={styles.footerMain}>
            <div className={styles.footerBrand}>
              <span className={styles.logo}>
                <img src="/logo.svg" alt="SenyerSub" className={styles.logoIcon} />
                SenyerSub
              </span>
              <p className={styles.footerDesc}>
                Органайзер подписок с напоминаниями об оплате
              </p>
            </div>

            <div className={styles.footerLinks}>
              <div className={styles.footerColumn}>
                <h4>Продукт</h4>
                <a href="#features">Возможности</a>
                <a href="#pricing">Тарифы</a>
                <Link to="/login">Войти</Link>
              </div>
              <div className={styles.footerColumn}>
                <h4>Правовая информация</h4>
                <Link to="/privacy">Политика конфиденциальности</Link>
              </div>
            </div>
          </div>

          <div className={styles.footerBottom}>
            <p>© 2026 SenyerSub. Ступников Арсений Сергеевич. Все права защищены.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};
