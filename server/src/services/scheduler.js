import cron from 'node-cron';
import { query } from '../db/index.js';
import { sendPaymentReminder, sendTrialEndingReminder } from './email.js';

// Запуск каждый день в 9:00
export const startScheduler = () => {
  cron.schedule('0 9 * * *', async () => {
    console.log('🕘 Запуск проверки напоминаний...');
    await checkAndSendReminders();
    await checkTrialSubscriptions();
  });

  console.log('⏰ Планировщик напоминаний запущен (ежедневно в 9:00)');
};

export const checkAndSendReminders = async () => {
  try {
    const today = new Date();
    const currentDay = today.getDate();

    // Получаем всех пользователей с их настройками
    const usersResult = await query(
      'SELECT id, email, name, notify_days FROM users'
    );

    for (const user of usersResult.rows) {
      // Получаем активные подписки пользователя
      const subsResult = await query(
        'SELECT id, name, emoji, price, billing_day FROM subscriptions WHERE user_id = $1 AND is_active = true',
        [user.id]
      );

      const subscriptionsToRemind = [];

      for (const sub of subsResult.rows) {
        // Расчёт дней до платежа
        let daysUntil;
        if (sub.billing_day >= currentDay) {
          daysUntil = sub.billing_day - currentDay;
        } else {
          // Следующий месяц
          const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
          daysUntil = daysInMonth - currentDay + sub.billing_day;
        }

        // Если дни до платежа совпадают с настройкой напоминания
        if (daysUntil === user.notify_days) {
          subscriptionsToRemind.push({
            id: sub.id,
            name: sub.name,
            emoji: sub.emoji,
            price: parseFloat(sub.price),
            billingDay: sub.billing_day,
          });
        }
      }

      // Отправляем напоминание, если есть подписки
      if (subscriptionsToRemind.length > 0) {
        await sendPaymentReminder(user.email, user.name, subscriptionsToRemind);
      }
    }

    console.log('✅ Проверка напоминаний завершена');
  } catch (error) {
    console.error('❌ Ошибка проверки напоминаний:', error);
  }
};

// Проверка триальных подписок
export const checkTrialSubscriptions = async () => {
  try {
    const today = new Date();
    const threeDaysFromNow = new Date();
    threeDaysFromNow.setDate(today.getDate() + 3);

    // Получаем триальные подписки, которые заканчиваются через 3 дня
    const result = await query(
      `SELECT s.id, s.name, s.emoji, s.price, s.trial_end_date, u.email, u.name as user_name
       FROM subscriptions s
       JOIN users u ON s.user_id = u.id
       WHERE s.is_trial = TRUE
         AND s.trial_end_date <= $1
         AND s.trial_end_date >= $2
         AND s.is_active = TRUE`,
      [threeDaysFromNow.toISOString().split('T')[0], today.toISOString().split('T')[0]]
    );

    for (const sub of result.rows) {
      const daysLeft = Math.ceil((new Date(sub.trial_end_date) - today) / (1000 * 60 * 60 * 24));

      await sendTrialEndingReminder(
        sub.email,
        sub.user_name,
        {
          name: sub.name,
          emoji: sub.emoji,
          price: parseFloat(sub.price),
          trialEndDate: sub.trial_end_date,
          daysLeft,
        }
      );

      console.log(`📧 Отправлено напоминание о триале: ${sub.name} для ${sub.email}`);
    }

    // Автоматически деактивируем истёкшие триалы
    await query(
      `UPDATE subscriptions
       SET is_active = FALSE
       WHERE is_trial = TRUE
         AND trial_end_date < $1
         AND is_active = TRUE`,
      [today.toISOString().split('T')[0]]
    );

    console.log('✅ Проверка триалов завершена');
  } catch (error) {
    console.error('❌ Ошибка проверки триалов:', error);
  }
};
