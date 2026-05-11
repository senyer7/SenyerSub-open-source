import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';

const router = Router();

router.use(authMiddleware);

// Получить все категории пользователя
router.get('/', async (req, res) => {
  try {
    const result = await query(
      'SELECT * FROM categories WHERE user_id = $1 ORDER BY name',
      [req.userId]
    );

    const categories = result.rows.map(row => ({
      id: row.id,
      name: row.name,
      emoji: row.emoji,
    }));

    res.json({ categories });
  } catch (error) {
    console.error('Ошибка получения категорий:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Создать категорию
router.post('/', async (req, res) => {
  try {
    console.log('Создание категории:', req.body, 'userId:', req.userId);
    const { name, emoji } = req.body;

    if (!name) {
      return res.status(400).json({ error: 'Введите название категории' });
    }

    const result = await query(
      'INSERT INTO categories (user_id, name, emoji) VALUES ($1, $2, $3) RETURNING *',
      [req.userId, name, emoji || '📁']
    );

    console.log('Категория создана:', result.rows[0]);
    const category = result.rows[0];

    res.status(201).json({
      category: {
        id: category.id,
        name: category.name,
        emoji: category.emoji,
      },
    });
  } catch (error) {
    console.error('Ошибка создания категории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// Удалить категорию
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const result = await query(
      'DELETE FROM categories WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Категория не найдена' });
    }

    res.json({ message: 'Категория удалена' });
  } catch (error) {
    console.error('Ошибка удаления категории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

export default router;
