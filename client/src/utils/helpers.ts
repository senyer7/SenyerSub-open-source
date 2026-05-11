/**
 * Маскирует email: example@mail.ru → e***e@m***.ru
 */
export const maskEmail = (email: string): string => {
  const [local, domain] = email.split('@');
  if (!domain) return email;

  const [domainName, tld] = domain.split('.');

  const maskPart = (str: string): string => {
    if (str.length <= 2) return str;
    return str[0] + '*'.repeat(Math.min(str.length - 2, 3)) + str[str.length - 1];
  };

  return `${maskPart(local)}@${maskPart(domainName)}.${tld}`;
};

/**
 * Форматирует число с разделителями: 1234567 → 1 234 567
 */
export const formatNumber = (num: number): string => {
  return num.toLocaleString('ru-RU');
};

/**
 * Форматирует цену: 999 → 999 ₽
 */
export const formatPrice = (price: number, currency = 'RUB'): string => {
  const symbols: Record<string, string> = {
    RUB: '₽',
    USD: '$',
    EUR: '€',
  };
  return `${formatNumber(price)} ${symbols[currency] || currency}`;
};

/**
 * Склонение слов: 1 подписка, 2 подписки, 5 подписок
 */
export const pluralize = (count: number, words: [string, string, string]): string => {
  const cases = [2, 0, 1, 1, 1, 2];
  const index = (count % 100 > 4 && count % 100 < 20) ? 2 : cases[Math.min(count % 10, 5)];
  return `${count} ${words[index]}`;
};

/**
 * Приветствие по времени суток
 */
export const getGreeting = (): string => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Доброе утро';
  if (hour >= 12 && hour < 18) return 'Добрый день';
  if (hour >= 18 && hour < 23) return 'Добрый вечер';
  return 'Доброй ночи';
};

/**
 * Дни до платежа
 */
export const getDaysUntilPayment = (billingDay: number): number => {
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

/**
 * Форматирование даты: 2026-01-31 → 31 января 2026
 */
export const formatDate = (date: string | Date): string => {
  const d = new Date(date);
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};
