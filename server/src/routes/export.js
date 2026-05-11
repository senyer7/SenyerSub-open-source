import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// Экспорт подписок в CSV
router.get('/csv', async (req, res) => {
  try {
    const result = await query(
      `SELECT s.name, s.emoji, s.price, s.currency, s.billing_day, s.is_active, s.is_trial, s.trial_end_date, s.notes,
              c.name as category_name
       FROM subscriptions s
       LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.user_id = $1
       ORDER BY s.billing_day ASC`,
      [req.userId]
    );

    // Заголовки CSV
    const headers = ['Название', 'Эмодзи', 'Цена', 'Валюта', 'День оплаты', 'Категория', 'Активна', 'Триал', 'Конец триала', 'Заметки'];

    // Данные
    const rows = result.rows.map(row => [
      row.name,
      row.emoji,
      row.price,
      row.currency,
      row.billing_day,
      row.category_name || '',
      row.is_active ? 'Да' : 'Нет',
      row.is_trial ? 'Да' : 'Нет',
      row.trial_end_date || '',
      row.notes || '',
    ]);

    // Формируем CSV с BOM для корректного отображения кириллицы в Excel
    const BOM = '\uFEFF';
    const csvContent = BOM + [
      headers.join(';'),
      ...rows.map(row => row.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(';'))
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="subscriptions.csv"');
    res.send(csvContent);

  } catch (error) {
    console.error('Ошибка экспорта:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Экспорт статистики в JSON
router.get('/json', async (req, res) => {
  try {
    const [subsResult, catsResult, statsResult] = await Promise.all([
      query(
        `SELECT s.*, c.name as category_name
         FROM subscriptions s
         LEFT JOIN categories c ON s.category_id = c.id
         WHERE s.user_id = $1`,
        [req.userId]
      ),
      query('SELECT * FROM categories WHERE user_id = $1', [req.userId]),
      query(
        `SELECT
          SUM(price) as monthly_total,
          COUNT(*) as total_subscriptions,
          COUNT(*) FILTER (WHERE is_active) as active_subscriptions,
          COUNT(*) FILTER (WHERE is_trial) as trial_subscriptions
         FROM subscriptions WHERE user_id = $1`,
        [req.userId]
      ),
    ]);

    const exportData = {
      exportDate: new Date().toISOString(),
      statistics: {
        monthlyTotal: parseFloat(statsResult.rows[0].monthly_total) || 0,
        totalSubscriptions: parseInt(statsResult.rows[0].total_subscriptions),
        activeSubscriptions: parseInt(statsResult.rows[0].active_subscriptions),
        trialSubscriptions: parseInt(statsResult.rows[0].trial_subscriptions),
      },
      categories: catsResult.rows.map(c => ({
        name: c.name,
        emoji: c.emoji,
      })),
      subscriptions: subsResult.rows.map(s => ({
        name: s.name,
        emoji: s.emoji,
        price: parseFloat(s.price),
        currency: s.currency,
        billingDay: s.billing_day,
        category: s.category_name,
        isActive: s.is_active,
        isTrial: s.is_trial,
        trialEndDate: s.trial_end_date,
        notes: s.notes,
        createdAt: s.created_at,
      })),
    };

    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="senyersub-export.json"');
    res.json(exportData);

  } catch (error) {
    console.error('Ошибка экспорта:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
