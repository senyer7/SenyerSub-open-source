import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

// Регистрация
router.post('/register', async (req, res) => {
  try {
    const { email, password, name, emoji, consent } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Заполните все поля' });
    }

    if (!consent) {
      return res.status(400).json({ error: 'Необходимо согласие на обработку персональных данных' });
    }

    // Усиленная валидация пароля
    if (password.length < 8) {
      return res.status(400).json({ error: 'Пароль должен быть не менее 8 символов' });
    }

    if (!/\d/.test(password)) {
      return res.status(400).json({ error: 'Пароль должен содержать хотя бы одну цифру' });
    }

    // Простая валидация email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ error: 'Некорректный формат email' });
    }

    // Проверка существования email
    const existing = await query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ error: 'Пользователь с таким email уже существует' });
    }

    // Хеширование пароля
    const passwordHash = await bcrypt.hash(password, 10);

    // Создание пользователя
    const result = await query(
      `INSERT INTO users (email, password_hash, name, emoji, consent_pd, consent_date)
       VALUES ($1, $2, $3, $4, $5, NOW())
       RETURNING id, email, name, emoji, notify_days`,
      [email.toLowerCase(), passwordHash, name, emoji || '😊', true]
    );

    const user = result.rows[0];

    // Генерация JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emoji: user.emoji,
        notifyDays: user.notify_days,
      },
    });
  } catch (error) {
    console.error('Ошибка регистрации:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Вход
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Введите email и пароль' });
    }

    // Поиск пользователя
    const result = await query(
      'SELECT id, email, password_hash, name, emoji, notify_days FROM users WHERE email = $1',
      [email.toLowerCase()]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    const user = result.rows[0];

    // Проверка пароля
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Неверный email или пароль' });
    }

    // Генерация JWT
    const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '30d' });

    res.json({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emoji: user.emoji,
        notifyDays: user.notify_days,
      },
    });
  } catch (error) {
    console.error('Ошибка входа:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Получение текущего пользователя
router.get('/me', authMiddleware, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, email, name, emoji, notify_days, telegram, vk, bio,
              is_looking_for_share, is_public, plan, plan_expires_at
       FROM users WHERE id = $1`,
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Пользователь не найден' });
    }

    const user = result.rows[0];

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emoji: user.emoji,
        notifyDays: user.notify_days,
        telegram: user.telegram,
        vk: user.vk,
        bio: user.bio,
        isLookingForShare: user.is_looking_for_share,
        isPublic: user.is_public,
        plan: user.plan,
        planExpiresAt: user.plan_expires_at,
      },
    });
  } catch (error) {
    console.error('Ошибка получения пользователя:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Обновление профиля
router.put('/profile', authMiddleware, async (req, res) => {
  try {
    const { name, emoji, notifyDays, telegram, vk, bio, isLookingForShare, isPublic } = req.body;

    const result = await query(
      `UPDATE users SET
        name = COALESCE($1, name),
        emoji = COALESCE($2, emoji),
        notify_days = COALESCE($3, notify_days),
        telegram = $4,
        vk = $5,
        bio = $6,
        is_looking_for_share = COALESCE($7, is_looking_for_share),
        is_public = COALESCE($8, is_public)
       WHERE id = $9
       RETURNING id, email, name, emoji, notify_days, telegram, vk, bio, is_looking_for_share, is_public, plan`,
      [name, emoji, notifyDays, telegram, vk, bio, isLookingForShare, isPublic, req.userId]
    );

    const user = result.rows[0];

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        emoji: user.emoji,
        notifyDays: user.notify_days,
        telegram: user.telegram,
        vk: user.vk,
        bio: user.bio,
        isLookingForShare: user.is_looking_for_share,
        isPublic: user.is_public,
        plan: user.plan,
      },
    });
  } catch (error) {
    console.error('Ошибка обновления профиля:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удаление аккаунта (152-ФЗ - право на удаление данных)
router.delete('/account', authMiddleware, async (req, res) => {
  try {
    await query('DELETE FROM users WHERE id = $1', [req.userId]);
    res.json({ message: 'Аккаунт удалён' });
  } catch (error) {
    console.error('Ошибка удаления аккаунта:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
