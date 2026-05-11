import jwt from 'jsonwebtoken';
import { query } from '../db/index.js';

export const authMiddleware = async (req, res, next) => {
  try {
    // Dev bypass: на локалке передайте заголовок X-Dev-User-Id
    if (process.env.NODE_ENV === 'development' && req.headers['x-dev-user-id']) {
      req.userId = Number(req.headers['x-dev-user-id']);
      return next();
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Требуется авторизация' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Проверка блокировки пользователя
    const result = await query(
      'SELECT is_blocked, blocked_reason FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Пользователь не найден' });
    }

    const user = result.rows[0];

    if (user.is_blocked) {
      return res.status(403).json({
        error: 'Аккаунт заблокирован',
        reason: user.blocked_reason || 'Нарушение правил сервиса',
      });
    }

    req.userId = decoded.userId;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Недействительный токен' });
  }
};
