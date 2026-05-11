import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export const sendPaymentReminder = async (email, userName, subscriptions) => {
  const subscriptionsList = subscriptions
    .map(s => `${s.emoji} ${s.name} — ${s.price.toLocaleString('ru-RU')} ₽ (${s.billingDay} числа)`)
    .join('\n');

  const totalAmount = subscriptions.reduce((sum, s) => sum + s.price, 0);

  const mailOptions = {
    from: process.env.SMTP_FROM || 'SenyerSub <noreply@example.com>',
    to: email,
    subject: `🔔 Напоминание об оплате подписок`,
    text: `Привет, ${userName}!

Скоро нужно оплатить следующие подписки:

${subscriptionsList}

Общая сумма: ${totalAmount.toLocaleString('ru-RU')} ₽

С уважением,
SenyerSub

---
© 2026 SenyerSub. Ступников Арсений Сергеевич.
Вы получили это письмо, потому что зарегистрированы в сервисе SenyerSub.`,

    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Montserrat', Arial, sans-serif; line-height: 1.6; color: #1a1a1a; }
    .container { max-width: 480px; margin: 0 auto; padding: 24px; }
    .header { text-align: center; margin-bottom: 24px; }
    .logo { font-size: 24px; font-weight: bold; color: #22c55e; }
    .card { background: #f8faf8; border-radius: 12px; padding: 20px; margin-bottom: 16px; }
    .subscription { display: flex; align-items: center; padding: 12px 0; border-bottom: 1px solid #e5e7eb; }
    .subscription:last-child { border-bottom: none; }
    .emoji { font-size: 24px; margin-right: 12px; }
    .name { flex: 1; }
    .price { font-weight: 600; color: #22c55e; }
    .total { background: #22c55e; color: white; padding: 16px; border-radius: 12px; text-align: center; }
    .total-label { font-size: 14px; opacity: 0.9; }
    .total-value { font-size: 24px; font-weight: bold; }
    .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">SenyerSub</div>
    </div>

    <p>Привет, ${userName}! 👋</p>
    <p>Скоро нужно оплатить следующие подписки:</p>

    <div class="card">
      ${subscriptions.map(s => `
        <div class="subscription">
          <span class="emoji">${s.emoji}</span>
          <span class="name">${s.name}<br><small style="color:#6b7280">${s.billingDay} числа</small></span>
          <span class="price">${s.price.toLocaleString('ru-RU')} ₽</span>
        </div>
      `).join('')}
    </div>

    <div class="total">
      <div class="total-label">Общая сумма</div>
      <div class="total-value">${totalAmount.toLocaleString('ru-RU')} ₽</div>
    </div>

    <div class="footer">
      <p>© 2026 SenyerSub. Ступников Арсений Сергеевич.</p>
      <p>Вы получили это письмо, потому что зарегистрированы в сервисе SenyerSub.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Письмо отправлено: ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Ошибка отправки письма на ${email}:`, error);
    return false;
  }
};

// Отправка напоминания о завершении триала
export const sendTrialEndingReminder = async (email, userName, subscription) => {
  const { name, emoji, price, daysLeft } = subscription;

  const mailOptions = {
    from: process.env.SMTP_FROM || 'SenyerSub <noreply@example.com>',
    to: email,
    subject: `⏰ Триальный период ${name} заканчивается через ${daysLeft} ${daysLeft === 1 ? 'день' : 'дня'}`,
    text: `Привет, ${userName}!

Триальный период подписки ${emoji} ${name} заканчивается через ${daysLeft} ${daysLeft === 1 ? 'день' : 'дня'}.

После окончания триала подписка автоматически деактивируется.

Стоимость полной подписки: ${price.toLocaleString('ru-RU')} ₽/мес

Не забудьте оформить оплату, чтобы продолжить пользоваться сервисом!

С уважением,
SenyerSub

---
© 2026 SenyerSub. Ступников Арсений Сергеевич.`,

    html: `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <style>
    body { font-family: 'Montserrat', Arial, sans-serif; line-height: 1.6; color: #1a1a1a; }
    .container { max-width: 480px; margin: 0 auto; padding: 24px; }
    .header { text-align: center; margin-bottom: 24px; }
    .logo { font-size: 24px; font-weight: bold; color: #22c55e; }
    .warning { background: #fef3c7; border-left: 4px solid #f59e0b; padding: 16px; border-radius: 8px; margin: 20px 0; }
    .subscription-card { background: #f8faf8; border-radius: 12px; padding: 24px; text-align: center; margin: 20px 0; }
    .emoji { font-size: 48px; }
    .sub-name { font-size: 20px; font-weight: 600; margin: 12px 0; }
    .price { font-size: 24px; color: #22c55e; font-weight: bold; }
    .cta { background: #22c55e; color: white; padding: 14px 28px; border-radius: 8px; text-decoration: none; display: inline-block; margin: 16px 0; }
    .footer { text-align: center; margin-top: 24px; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div class="logo">SenyerSub</div>
    </div>

    <p>Привет, ${userName}! 👋</p>

    <div class="warning">
      <strong>⏰ Внимание!</strong><br>
      Триальный период заканчивается через <strong>${daysLeft} ${daysLeft === 1 ? 'день' : 'дня'}</strong>
    </div>

    <div class="subscription-card">
      <div class="emoji">${emoji}</div>
      <div class="sub-name">${name}</div>
      <div class="price">${price.toLocaleString('ru-RU')} ₽/мес</div>
    </div>

    <p style="text-align: center;">
      После окончания триала подписка автоматически деактивируется.
    </p>

    <p style="text-align: center;">
      <a href="${process.env.CLIENT_URL || 'http://localhost:3000'}" class="cta">
        Перейти в SenyerSub
      </a>
    </p>

    <div class="footer">
      <p>© 2026 SenyerSub. Ступников Арсений Сергеевич.</p>
      <p>Вы получили это письмо, потому что зарегистрированы в сервисе SenyerSub.</p>
    </div>
  </div>
</body>
</html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    console.log(`✉️ Напоминание о триале отправлено: ${email}`);
    return true;
  } catch (error) {
    console.error(`❌ Ошибка отправки письма на ${email}:`, error);
    return false;
  }
};

// Проверка подключения к SMTP
export const verifyEmailConnection = async () => {
  try {
    await transporter.verify();
    console.log('✅ SMTP подключение успешно');
    return true;
  } catch (error) {
    console.error('❌ Ошибка SMTP подключения:', error.message);
    return false;
  }
};
