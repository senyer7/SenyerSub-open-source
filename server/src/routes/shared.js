import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// Получить все доступные совместные подписки
router.get('/available', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        ss.id,
        ss.max_members,
        ss.price_per_member,
        ss.description,
        ss.created_at,
        s.name as subscription_name,
        s.emoji as subscription_emoji,
        s.price as full_price,
        u.name as owner_name,
        u.emoji as owner_emoji,
        u.telegram as owner_telegram,
        u.vk as owner_vk,
        (SELECT COUNT(*) FROM shared_members WHERE shared_subscription_id = ss.id AND status = 'approved') as current_members
      FROM shared_subscriptions ss
      JOIN subscriptions s ON ss.subscription_id = s.id
      JOIN users u ON ss.owner_id = u.id
      WHERE ss.is_active = TRUE
        AND u.is_public = TRUE
        AND u.is_blocked = FALSE
        AND ss.owner_id != $1
      ORDER BY ss.created_at DESC
    `, [req.userId]);

    const shared = result.rows.map(row => ({
      id: row.id,
      subscriptionName: row.subscription_name,
      subscriptionEmoji: row.subscription_emoji,
      fullPrice: parseFloat(row.full_price),
      pricePerMember: parseFloat(row.price_per_member),
      maxMembers: row.max_members,
      currentMembers: parseInt(row.current_members),
      description: row.description,
      owner: {
        name: row.owner_name,
        emoji: row.owner_emoji,
        telegram: row.owner_telegram,
        vk: row.owner_vk,
      },
      createdAt: row.created_at,
    }));

    res.json({ shared });
  } catch (error) {
    console.error('Ошибка получения совместных подписок:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Мои совместные подписки (как владелец)
router.get('/my', async (req, res) => {
  try {
    const result = await query(`
      SELECT
        ss.*,
        s.name as subscription_name,
        s.emoji as subscription_emoji,
        s.price as full_price,
        (
          SELECT json_agg(json_build_object(
            'id', sm.id,
            'userId', sm.user_id,
            'status', sm.status,
            'userName', u.name,
            'userEmoji', u.emoji,
            'telegram', u.telegram
          ))
          FROM shared_members sm
          JOIN users u ON sm.user_id = u.id
          WHERE sm.shared_subscription_id = ss.id
        ) as members
      FROM shared_subscriptions ss
      JOIN subscriptions s ON ss.subscription_id = s.id
      WHERE ss.owner_id = $1
      ORDER BY ss.created_at DESC
    `, [req.userId]);

    const shared = result.rows.map(row => ({
      id: row.id,
      subscriptionId: row.subscription_id,
      subscriptionName: row.subscription_name,
      subscriptionEmoji: row.subscription_emoji,
      fullPrice: parseFloat(row.full_price),
      pricePerMember: parseFloat(row.price_per_member),
      maxMembers: row.max_members,
      description: row.description,
      isActive: row.is_active,
      members: row.members || [],
      createdAt: row.created_at,
    }));

    res.json({ shared });
  } catch (error) {
    console.error('Ошибка получения моих совместных подписок:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Создать совместную подписку
router.post('/', async (req, res) => {
  try {
    const { subscriptionId, maxMembers, pricePerMember, description } = req.body;

    // Проверяем, что подписка принадлежит пользователю
    const subCheck = await query(
      'SELECT id FROM subscriptions WHERE id = $1 AND user_id = $2',
      [subscriptionId, req.userId]
    );

    if (subCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Подписка не найдена' });
    }

    const result = await query(`
      INSERT INTO shared_subscriptions (subscription_id, owner_id, max_members, price_per_member, description)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `, [subscriptionId, req.userId, maxMembers || 4, pricePerMember, description]);

    res.status(201).json({ shared: result.rows[0] });
  } catch (error) {
    console.error('Ошибка создания совместной подписки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Подать заявку на участие
router.post('/:id/join', async (req, res) => {
  try {
    const { id } = req.params;

    // Проверяем, что подписка существует и активна
    const sharedCheck = await query(
      'SELECT * FROM shared_subscriptions WHERE id = $1 AND is_active = TRUE',
      [id]
    );

    if (sharedCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Совместная подписка не найдена' });
    }

    // Проверяем, что пользователь не владелец
    if (sharedCheck.rows[0].owner_id === req.userId) {
      return res.status(400).json({ error: 'Нельзя присоединиться к своей подписке' });
    }

    // Проверяем, есть ли уже заявка
    const memberCheck = await query(
      'SELECT id FROM shared_members WHERE shared_subscription_id = $1 AND user_id = $2',
      [id, req.userId]
    );

    if (memberCheck.rows.length > 0) {
      return res.status(400).json({ error: 'Заявка уже подана' });
    }

    // Проверяем лимит участников
    const countResult = await query(
      "SELECT COUNT(*) as count FROM shared_members WHERE shared_subscription_id = $1 AND status = 'approved'",
      [id]
    );

    if (parseInt(countResult.rows[0].count) >= sharedCheck.rows[0].max_members) {
      return res.status(400).json({ error: 'Все места заняты' });
    }

    await query(
      'INSERT INTO shared_members (shared_subscription_id, user_id) VALUES ($1, $2)',
      [id, req.userId]
    );

    res.json({ message: 'Заявка отправлена' });
  } catch (error) {
    console.error('Ошибка подачи заявки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Одобрить/отклонить заявку (для владельца)
router.put('/members/:memberId', async (req, res) => {
  try {
    const { memberId } = req.params;
    const { status } = req.body; // approved или rejected

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Неверный статус' });
    }

    // Проверяем, что пользователь — владелец
    const memberCheck = await query(`
      SELECT sm.*, ss.owner_id
      FROM shared_members sm
      JOIN shared_subscriptions ss ON sm.shared_subscription_id = ss.id
      WHERE sm.id = $1
    `, [memberId]);

    if (memberCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Заявка не найдена' });
    }

    if (memberCheck.rows[0].owner_id !== req.userId) {
      return res.status(403).json({ error: 'Доступ запрещён' });
    }

    await query('UPDATE shared_members SET status = $1 WHERE id = $2', [status, memberId]);

    res.json({ message: status === 'approved' ? 'Заявка одобрена' : 'Заявка отклонена' });
  } catch (error) {
    console.error('Ошибка обновления заявки:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удалить совместную подписку
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM shared_subscriptions WHERE id = $1 AND owner_id = $2 RETURNING id',
      [id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Не найдено' });
    }

    res.json({ message: 'Удалено' });
  } catch (error) {
    console.error('Ошибка удаления:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
