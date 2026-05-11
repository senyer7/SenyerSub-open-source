import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Все защищены middleware
router.use(authMiddleware);

// Получить все подписки
router.get('/', async (req, res) => {
  try {
    const result = await query(
      `SELECT s.*, c.name as category_name, c.emoji as category_emoji
       FROM subscriptions s
       LEFT JOIN categories c ON s.category_id = c.id
       WHERE s.user_id = $1
       ORDER BY s.billing_day ASC`,
      [req.userId]
    );

    const subscriptions = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      emoji: row.emoji,
      price: parseFloat(row.price),
      currency: row.currency,
      billingDay: row.billing_day,
      categoryId: row.category_id,
      categoryName: row.category_name,
      notes: row.notes,
      isActive: row.is_active,
      isTrial: row.is_trial,
      trialEndDate: row.trial_end_date,
    }));

    res.json({ subscriptions });
  } catch (error) {
    console.error('Ошибка получения подписок:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Создать подписку
router.post('/', async (req, res) => {
  try {
    const { name, emoji, price, billingDay, categoryId, notes, isTrial, trialEndDate } = req.body;

    if (!name || price === undefined || !billingDay) {
      return res.status(400).json({ error: 'Заполните обязательные поля' });
    }

    const result = await query(
      `INSERT INTO subscriptions (user_id, name, emoji, price, billing_day, category_id, notes, is_trial, trial_end_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       RETURNING *`,
      [req.userId, name, emoji || '📦', price, billingDay, categoryId || null, notes || null, isTrial || false, trialEndDate || null]
    );

    const subscription = result.rows[0];

    res.status(201).json({
      subscription: {
        id: subscription.id,
        name: subscription.name,
        emoji: subscription.emoji,
        price: parseFloat(subscription.price),
        billingDay: subscription.billing_day,
        categoryId: subscription.category_id,
        isActive: subscription.is_active,
        isTrial: subscription.is_trial,
        trialEndDate: subscription.trial_end_date,
      },
    });
  } catch (error) {
    console.error('Ошибка создания подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Обновить подписку
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, emoji, price, billingDay, categoryId, notes, isActive, isTrial, trialEndDate } = req.body;

    const result = await query(
      `UPDATE subscriptions
       SET name = $1, emoji = $2, price = $3, billing_day = $4, category_id = $5, notes = $6, is_active = $7, is_trial = $8, trial_end_date = $9
       WHERE id = $10 AND user_id = $11
       RETURNING *`,
      [name, emoji, price, billingDay, categoryId || null, notes, isActive, isTrial || false, trialEndDate || null, id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Подписка не найдена' });
    }

    res.json({ subscription: result.rows[0] });
  } catch (error) {
    console.error('Ошибка обновления подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удалить подписку
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM subscriptions WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Подписка не найдена' });
    }

    res.json({ message: 'Подписка удалена' });
  } catch (error) {
    console.error('Ошибка удаления подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
