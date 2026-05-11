import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// Получить статистику
router.get('/', async (req, res) => {
  try {
    // Получаем активные подписки пользователя
    const subsResult = await query(
      `SELECT s.*, c.name as category_name, c.emoji as category_emoji
       FROM subscriptions s
       LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.user_id = $1 AND s.is_active = true`,
      [req.userId]
    );

    const subscriptions = subsResult.rows;

    // Расчёт общей суммы в месяц
    const totalMonth = subscriptions.reduce((sum, s) => sum + parseFloat(s.price), 0);

    // Квартал и год
    const totalQuarter = totalMonth * 3;
    const totalYear = totalMonth * 12;

    // Расчёт дней до платежа
    const today = new Date();
    const currentDay = today.getDate();

    const upcomingPayments = subscriptions
      .map(s => {
        let daysUntil;
        if (s.billing_day >= currentDay) {
          daysUntil = s.billing_day - currentDay;
        } else {
          // Следующий месяц
          const daysInMonth = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
          daysUntil = daysInMonth - currentDay + s.billing_day;
        }

        return {
          id: s.id,
          name: s.name,
          emoji: s.emoji,
          price: parseFloat(s.price),
          billingDay: s.billing_day,
          daysUntil,
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil);

    // Группировка по категориям
    const categoryMap = new Map();

    for (const s of subscriptions) {
      const catKey = s.category_name || 'Без категории';
      const catEmoji = s.category_emoji || '📦';

      if (!categoryMap.has(catKey)) {
        categoryMap.set(catKey, { emoji: catEmoji, total: 0, count: 0 });
      }

      const cat = categoryMap.get(catKey);
      cat.total += parseFloat(s.price);
      cat.count += 1;
    }

    const byCategory = Array.from(categoryMap.entries())
      .map(([categoryName, data]) => ({
        categoryName,
        emoji: data.emoji,
        total: data.total,
        count: data.count,
      }))
      .sort((a, b) => b.total - a.total);

    res.json({
      totalMonth,
      totalQuarter,
      totalYear,
      upcomingPayments,
      byCategory,
    });
  } catch (error) {
    console.error('Ошибка получения статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
