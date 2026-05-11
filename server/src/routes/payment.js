import { Router } from 'express';
import { query } from '../db/index.js';
import { authMiddleware } from '../middleware/auth.js';
import { createPayment, checkPaymentStatus, handleYookassaWebhook } from '../services/payment.js';

const router = Router();

// ========================================
// Создание платежа (защищённый роут)
// ========================================
router.post('/create', authMiddleware, async (req, res) => {
  try {
    const { planType } = req.body;

    // Тарифы
    const plans = {
      pro_monthly: {
        amount: 199,
        description: 'SenyerSub Pro - Месяц',
      },
      pro_yearly: {
        amount: 1990,
        description: 'SenyerSub Pro - Год (скидка 17%)',
      },
    };

    const selectedPlan = plans[planType];

    if (!selectedPlan) {
      return res.status(400).json({ error: 'Неверный тариф' });
    }

    const payment = await createPayment(
      req.userId,
      selectedPlan.amount,
      selectedPlan.description,
      planType
    );

    res.json({
      paymentId: payment.paymentId,
      confirmationUrl: payment.confirmationUrl,
    });
  } catch (error) {
    console.error('Ошибка создания платежа:', error);
    res.status(500).json({ error: 'Ошибка создания платежа' });
  }
});

// ========================================
// Проверка статуса платежа
// ========================================
router.get('/status/:paymentId', authMiddleware, async (req, res) => {
  try {
    const { paymentId } = req.params;

    const status = await checkPaymentStatus(paymentId);

    res.json(status);
  } catch (error) {
    console.error('Ошибка проверки статуса:', error);
    res.status(500).json({ error: 'Ошибка проверки статуса' });
  }
});

// ========================================
// Webhook от ЮKassa (с верификацией подписи!)
// ========================================
router.post('/webhook', async (req, res) => {
  try {
    // Получаем подпись из заголовка
    const signature = req.headers['x-yookassa-signature'];

    if (!signature) {
      return res.status(401).json({ error: 'Отсутствует подпись' });
    }

    await handleYookassaWebhook(req.body, signature);
    res.json({ success: true });
  } catch (error) {
    console.error('Ошибка webhook:', error);
    res.status(403).json({ error: 'Недействительный webhook' });
  }
});

// ========================================
// История платежей пользователя
// ========================================
router.get('/history', authMiddleware, async (req, res) => {
  try {
    const result = await query(
      `SELECT id, yookassa_payment_id, amount, plan_type, status, created_at
       FROM payment_transactions
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.userId]
    );

    const payments = result.rows.map(row => ({
      id: row.id,
      paymentId: row.yookassa_payment_id,
      amount: parseFloat(row.amount),
      planType: row.plan_type,
      status: row.status,
      createdAt: row.created_at,
    }));

    res.json({ payments });
  } catch (error) {
    console.error('Ошибка получения истории:', error);
    res.status(500).json({ error: 'Ошибка сервера' });
  }
});

// ========================================
// Тарифные планы (публичный роут)
// ========================================
router.get('/plans', async (req, res) => {
  res.json({
    plans: [
      {
        id: 'free',
        name: 'Free',
        price: 0,
        features: [
          'До 10 подписок',
          'Email-напоминания',
          'Базовая статистика',
        ],
      },
      {
        id: 'pro_monthly',
        name: 'Pro (месяц)',
        price: 199,
        features: [
          'Безлимитные подписки',
          'Совместные подписки',
          'Расширенная статистика',
          'Экспорт данных',
          'Приоритетная поддержка',
        ],
      },
      {
        id: 'pro_yearly',
        name: 'Pro (год)',
        price: 1990,
        discount: '17%',
        features: [
          'Все функции Pro',
          'Скидка 17%',
          'Безлимитные подписки',
          'Совместные подписки',
        ],
      },
    ],
  });
});

export default router;
