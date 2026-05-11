import fetch from 'node-fetch';
import crypto from 'crypto';
import { query } from '../db/index.js';

// ========================================
// ЮKassa интеграция для самозанятых
// ========================================

const YOOKASSA_SHOP_ID = process.env.YOOKASSA_SHOP_ID;
const YOOKASSA_SECRET_KEY = process.env.YOOKASSA_SECRET_KEY;
const YOOKASSA_API_URL = 'https://api.yookassa.ru/v3';

// ========================================
// Верификация webhook от ЮKassa
// ========================================
export const verifyYookassaWebhook = (body, signature) => {
  try {
    // ЮKassa отправляет подпись в формате SHA256
    const hash = crypto
      .createHmac('sha256', YOOKASSA_SECRET_KEY)
      .update(JSON.stringify(body))
      .digest('hex');

    return hash === signature;
  } catch (error) {
    console.error('Ошибка верификации webhook:', error);
    return false;
  }
};

// Создание платежа
export const createPayment = async (userId, amount, description, planType) => {
  try {
    // Генерируем уникальный ключ идемпотентности
    const idempotenceKey = `${userId}-${Date.now()}`;

    // Базовая аутентификация для ЮKassa
    const auth = Buffer.from(`${YOOKASSA_SHOP_ID}:${YOOKASSA_SECRET_KEY}`).toString('base64');

    const response = await fetch(`${YOOKASSA_API_URL}/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotence-Key': idempotenceKey,
        'Authorization': `Basic ${auth}`,
      },
      body: JSON.stringify({
        amount: {
          value: amount.toFixed(2),
          currency: 'RUB',
        },
        confirmation: {
          type: 'redirect',
          return_url: `${process.env.CLIENT_URL}/payment/success`,
        },
        capture: true, // Автоматическое списание
        description: description,
        metadata: {
          user_id: userId,
          plan_type: planType,
        },
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`ЮKassa error: ${JSON.stringify(data)}`);
    }

    // Сохраняем платёж в БД
    await query(
      `INSERT INTO payment_transactions (user_id, yookassa_payment_id, amount, plan_type, status)
       VALUES ($1, $2, $3, $4, 'pending')`,
      [userId, data.id, amount, planType]
    );

    return {
      paymentId: data.id,
      confirmationUrl: data.confirmation.confirmation_url,
      status: data.status,
    };
  } catch (error) {
    console.error('Ошибка создания платежа:', error);
    throw error;
  }
};

// Проверка статуса платежа
export const checkPaymentStatus = async (paymentId) => {
  try {
    const auth = Buffer.from(`${YOOKASSA_SHOP_ID}:${YOOKASSA_SECRET_KEY}`).toString('base64');

    const response = await fetch(`${YOOKASSA_API_URL}/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
      },
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`ЮKassa error: ${JSON.stringify(data)}`);
    }

    return {
      status: data.status,
      paid: data.paid,
      amount: data.amount.value,
      metadata: data.metadata,
    };
  } catch (error) {
    console.error('Ошибка проверки платежа:', error);
    throw error;
  }
};

// Webhook обработчик от ЮKassa
export const handleYookassaWebhook = async (notification, signature) => {
  try {
    // КРИТИЧНО: Проверяем подпись от ЮKassa
    if (!verifyYookassaWebhook(notification, signature)) {
      throw new Error('Недействительная подпись webhook');
    }

    const payment = notification.object;

    // Обновляем статус в БД
    await query(
      'UPDATE payment_transactions SET status = $1 WHERE yookassa_payment_id = $2',
      [payment.status, payment.id]
    );

    // Если платёж успешен - обновляем план пользователя
    if (payment.status === 'succeeded' && payment.paid) {
      const userId = payment.metadata.user_id;
      const planType = payment.metadata.plan_type;

      // Определяем срок действия плана
      let expiresAt;
      if (planType === 'pro_monthly') {
        expiresAt = new Date();
        expiresAt.setMonth(expiresAt.getMonth() + 1);
      } else if (planType === 'pro_yearly') {
        expiresAt = new Date();
        expiresAt.setFullYear(expiresAt.getFullYear() + 1);
      }

      await query(
        'UPDATE users SET plan = $1, plan_expires_at = $2 WHERE id = $3',
        ['pro', expiresAt, userId]
      );

      console.log(`✅ План пользователя ${userId} обновлён на ${planType}`);
    }

    return { success: true };
  } catch (error) {
    console.error('Ошибка обработки webhook:', error);
    throw error;
  }
};

// Возврат платежа (для законности)
export const refundPayment = async (paymentId, amount, reason) => {
  try {
    const idempotenceKey = `refund-${paymentId}-${Date.now()}`;
    const auth = Buffer.from(`${YOOKASSA_SHOP_ID}:${YOOKASSA_SECRET_KEY}`).toString('base64');

    const response = await fetch(`${YOOKASSA_API_URL}/refunds`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotence-Key': idempotenceKey,
        'Authorization': `Basic ${auth}`,
      },
      body: JSON.stringify({
        payment_id: paymentId,
        amount: {
          value: amount.toFixed(2),
          currency: 'RUB',
        },
        description: reason || 'Возврат средств',
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(`ЮKassa error: ${JSON.stringify(data)}`);
    }

    return {
      refundId: data.id,
      status: data.status,
    };
  } catch (error) {
    console.error('Ошибка возврата платежа:', error);
    throw error;
  }
};
