import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Секретный ключ админа (в продакшене хранить в .env)
const ADMIN_SECRET = process.env.ADMIN_SECRET || 'admin2026';

// Middleware проверки админа
const adminMiddleware = (req, res, next) => {
  // Заголовки приходят в нижнем регистре
  const adminKey = req.headers['x-admin-key'] || req.headers['X-Admin-Key'];

  console.log('Admin key received:', adminKey);
  console.log('Expected:', ADMIN_SECRET);

  if (!adminKey || adminKey !== ADMIN_SECRET) {
    return res.status(403).json({ error: 'Доступ запрещён' });
  }

  next();
};

router.use(adminMiddleware);

// Общая статистика сервиса
router.get('/stats', async (req, res) => {
  try {
    // Количество пользователей
    const usersResult = await query('SELECT COUNT(*) as count FROM users');
    const totalUsers = parseInt(usersResult.rows[0].count);

    // Количество подписок
    const subsResult = await query('SELECT COUNT(*) as count FROM subscriptions');
    const totalSubscriptions = parseInt(subsResult.rows[0].count);

    // Количество активных подписок
    const activeSubsResult = await query('SELECT COUNT(*) as count FROM subscriptions WHERE is_active = true');
    const activeSubscriptions = parseInt(activeSubsResult.rows[0].count);

    // Общая сумма всех подписок в месяц
    const totalAmountResult = await query('SELECT COALESCE(SUM(price), 0) as total FROM subscriptions WHERE is_active = true');
    const totalMonthlyAmount = parseFloat(totalAmountResult.rows[0].total);

    // Топ подписок по популярности
    const topSubsResult = await query(`
      SELECT LOWER(name) as name, COUNT(*) as count, AVG(price) as avg_price
      FROM subscriptions
      WHERE is_active = true
      GROUP BY LOWER(name)
      ORDER BY count DESC
      LIMIT 10
    `);

    const topSubscriptions = topSubsResult.rows.map(row => ({
      name: row.name,
      count: parseInt(row.count),
      avgPrice: parseFloat(row.avg_price).toFixed(2),
    }));

    // Регистрации за последние 7 дней
    const recentUsersResult = await query(`
      SELECT DATE(created_at) as date, COUNT(*) as count
      FROM users
      WHERE created_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(created_at)
      ORDER BY date DESC
    `);

    const recentRegistrations = recentUsersResult.rows.map(row => ({
      date: row.date,
      count: parseInt(row.count),
    }));

    // Средняя сумма подписок на пользователя
    const avgPerUserResult = await query(`
      SELECT AVG(user_total) as avg_total
      FROM (
        SELECT user_id, SUM(price) as user_total
        FROM subscriptions
        WHERE is_active = true
        GROUP BY user_id
      ) as user_totals
    `);
    const avgPerUser = parseFloat(avgPerUserResult.rows[0].avg_total || 0).toFixed(2);

    // Количество категорий
    const categoriesResult = await query('SELECT COUNT(*) as count FROM categories');
    const totalCategories = parseInt(categoriesResult.rows[0].count);

    res.json({
      overview: {
        totalUsers,
        totalSubscriptions,
        activeSubscriptions,
        totalMonthlyAmount,
        avgPerUser,
        totalCategories,
      },
      topSubscriptions,
      recentRegistrations,
    });
  } catch (error) {
    console.error('Ошибка получения админ-статистики:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Список всех пользователей
router.get('/users', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        u.id,
        u.email,
        u.name,
        u.emoji,
        u.plan,
        u.telegram,
        u.is_blocked,
        u.blocked_reason,
        u.created_at,
        COUNT(s.id) as subscription_count,
        COALESCE(SUM(CASE WHEN s.is_active THEN s.price ELSE 0 END), 0) as total_monthly
      FROM users u
      LEFT JOIN subscriptions s ON u.id = s.user_id
      GROUP BY u.id
      ORDER BY u.created_at DESC
    `);

    const users = result.rows.map(row => ({
      id: row.id,
      email: row.email,
      name: row.name,
      emoji: row.emoji,
      plan: row.plan,
      telegram: row.telegram,
      isBlocked: row.is_blocked,
      blockedReason: row.blocked_reason,
      createdAt: row.created_at,
      subscriptionCount: parseInt(row.subscription_count),
      totalMonthly: parseFloat(row.total_monthly),
    }));

    res.json({ users });
  } catch (error) {
    console.error('Ошибка получения пользователей:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Заблокировать пользователя
router.post('/users/:id/block', async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;

    await query(
      'UPDATE users SET is_blocked = TRUE, blocked_reason = $1 WHERE id = $2',
      [reason || 'Нарушение правил', id]
    );

    res.json({ message: 'Пользователь заблокирован' });
  } catch (error) {
    console.error('Ошибка блокировки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Разблокировать пользователя
router.post('/users/:id/unblock', async (req, res) => {
  try {
    const { id } = req.params;

    await query(
      'UPDATE users SET is_blocked = FALSE, blocked_reason = NULL WHERE id = $1',
      [id]
    );

    res.json({ message: 'Пользователь разблокирован' });
  } catch (error) {
    console.error('Ошибка разблокировки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Изменить тариф пользователя
router.put('/users/:id/plan', async (req, res) => {
  try {
    const { id } = req.params;
    const { plan, expiresAt } = req.body;

    await query(
      'UPDATE users SET plan = $1, plan_expires_at = $2 WHERE id = $3',
      [plan, expiresAt || null, id]
    );

    res.json({ message: 'Тариф обновлён' });
  } catch (error) {
    console.error('Ошибка обновления тарифа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удалить пользователя
router.delete('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    await query('DELETE FROM users WHERE id = $1', [id]);

    res.json({ message: 'Пользователь удалён' });
  } catch (error) {
    console.error('Ошибка удаления пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Редактировать подписку пользователя
router.put('/subscriptions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { name, emoji, price, billingDay, isActive, isTrial, trialEndDate } = req.body;

    await query(
      `UPDATE subscriptions SET
        name = COALESCE($1, name),
        emoji = COALESCE($2, emoji),
        price = COALESCE($3, price),
        billing_day = COALESCE($4, billing_day),
        is_active = COALESCE($5, is_active),
        is_trial = COALESCE($6, is_trial),
        trial_end_date = $7
      WHERE id = $8`,
      [name, emoji, price, billingDay, isActive, isTrial, trialEndDate || null, id]
    );

    res.json({ message: 'Подписка обновлена' });
  } catch (error) {
    console.error('Ошибка обновления подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удалить подписку
router.delete('/subscriptions/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await query('DELETE FROM subscriptions WHERE id = $1', [id]);
    res.json({ message: 'Подписка удалена' });
  } catch (error) {
    console.error('Ошибка удаления подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Добавить подписку пользователю
router.post('/users/:userId/subscriptions', async (req, res) => {
  try {
    const { userId } = req.params;
    const { name, emoji, price, billingDay, isTrial, trialEndDate } = req.body;

    const result = await query(
      `INSERT INTO subscriptions (user_id, name, emoji, price, billing_day, is_trial, trial_end_date)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id`,
      [userId, name, emoji || '📦', price || 0, billingDay || 1, isTrial || false, trialEndDate || null]
    );

    res.json({ message: 'Подписка добавлена', subscriptionId: result.rows[0].id });
  } catch (error) {
    console.error('Ошибка добавления подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Получить детальную информацию о пользователе
router.get('/users/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const userResult = await query('SELECT * FROM users WHERE id = $1', [id]);

    if (userResult.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const user = userResult.rows[0];

    const subsResult = await query(
      'SELECT * FROM subscriptions WHERE user_id = $1 ORDER BY created_at DESC',
      [id]
    );

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emoji: user.emoji,
        telegram: user.telegram,
        vk: user.vk,
        bio: user.bio,
        plan: user.plan,
        planExpiresAt: user.plan_expires_at,
        isBlocked: user.is_blocked,
        blockedReason: user.blocked_reason,
        isLookingForShare: user.is_looking_for_share,
        isPublic: user.is_public,
        createdAt: user.created_at,
      },
      subscriptions: subsResult.rows.map(s => ({
        id: s.id,
        name: s.name,
        emoji: s.emoji,
        price: parseFloat(s.price),
        billingDay: s.billing_day,
        isActive: s.is_active,
        isTrial: s.is_trial,
      })),
    });
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
