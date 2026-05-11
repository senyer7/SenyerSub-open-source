# senyersub

сервис для управления подписками — отслеживание расходов, напоминания о списаниях, совместные подписки.

раньше это был мой рабочий сервис. проект выложен в сыром виде — полная продакшн-версия не показана намеренно.

по всем вопросам — [обратная связь на senyer7.ru](https://senyer7.ru)

---

## что умеет

- добавлять и отслеживать подписки с ценой, датой списания и категорией
- считать расходы по месяцам, кварталам и годам с разбивкой по категориям
- отправлять email-напоминания за N дней до списания
- отслеживать триальные периоды и уведомлять об их окончании
- создавать совместные подписки и приглашать в них других пользователей
- экспортировать данные в csv или json
- freemium-модель: бесплатно до 10 подписок, pro — безлимит

---

## стек

**фронтенд:**

- react 18 + typescript (vite)
- react router dom 6
- css modules

**бэкенд:**

- node.js + express (es modules)
- postgresql (pg driver)
- jwt (30 дней)
- bcrypt (хеширование паролей)
- nodemailer (email)
- node-cron (ежедневные уведомления в 9:00 utc)

**платежи:**

- юkassa (российский платёжный провайдер)

---

## структура проекта

```
SenyerSub/
├── client/          # react-приложение
│   └── src/
│       ├── pages/   # страницы
│       ├── components/
│       ├── context/ # authcontext
│       ├── hooks/
│       └── api/     # http-клиент
│
└── server/          # express-сервер
    └── src/
        ├── index.js
        ├── routes/
        ├── middleware/
        ├── services/ # email, платежи, cron
        └── db/       # схема и подключение
```

---

## запуск локально

### требования

- node.js 18+
- postgresql 14+

### переменные окружения (server/.env)

```env
# база данных
DATABASE_URL=postgresql://user:pass@localhost:5432/senyersub

# сервер
PORT=5000
NODE_ENV=development

# jwt
JWT_SECRET=your-secret-key

# admin
ADMIN_SECRET=your-admin-key

# smtp (email)
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@example.com
SMTP_PASS=your-password
SMTP_FROM=SenyerSub <noreply@example.com>

# cors
CLIENT_URL=http://localhost:3000

# юkassa
YOOKASSA_SHOP_ID=your-shop-id
YOOKASSA_SECRET_KEY=your-secret-key
```

### установка и запуск

```bash
# бэкенд
cd server
npm install
npm start

# фронтенд (в другом терминале)
cd client
npm install
npm run dev
```

---

## планы

| план        | цена      | лимит подписок | экспорт    | совместные |
| ----------- | --------- | -------------- | ---------- | ---------- |
| free        | 0₽        | до 10          | нет        | нет        |
| pro monthly | 199₽/мес  | безлимит       | csv + json | да         |
| pro yearly  | 1990₽/год | безлимит       | csv + json | да         |

---

## api документация

базовый url: `/api`

### аутентификация

большинство эндпоинтов требуют заголовок:

```
Authorization: Bearer <jwt-token>
```

---

### auth

#### `POST /api/auth/register`

регистрация нового пользователя.

**body:**

```json
{
  "email": "user@example.com",
  "password": "secret123",
  "name": "Арсений",
  "emoji": "🐱",
  "consent_pd": true
}
```

**ответ `201`:**

```json
{
  "token": "eyJ...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "name": "Арсений",
    "emoji": "🐱",
    "plan": "free"
  }
}
```

---

#### `POST /api/auth/login`

вход по email и паролю.

**body:**

```json
{
  "email": "user@example.com",
  "password": "secret123"
}
```

**ответ `200`:**

```json
{
  "token": "eyJ...",
  "user": { ... }
}
```

---

#### `GET /api/auth/me`

получить профиль текущего пользователя.

**ответ `200`:**

```json
{
  "id": 1,
  "email": "user@example.com",
  "name": "Арсений",
  "emoji": "🐱",
  "plan": "free",
  "plan_expires_at": null,
  "notify_days_before": 3,
  "telegram": "@senyer7",
  "vk": null,
  "bio": "ищу компанию для яндекса",
  "is_public": false,
  "is_looking_for_share": false
}
```

---

#### `PUT /api/auth/profile`

обновить профиль.

**body (все поля опциональны):**

```json
{
  "name": "Арсений",
  "emoji": "🐱",
  "notify_days_before": 5,
  "telegram": "@senyer7",
  "vk": "vk.com/id1",
  "bio": "ищу компанию для netflix",
  "is_public": true,
  "is_looking_for_share": true
}
```

---

#### `DELETE /api/auth/account`

удалить аккаунт. все данные стираются (соответствует 152-ФЗ РФ).

---

### subscriptions

#### `GET /api/subscriptions`

получить все подписки пользователя.

**ответ `200`:**

```json
[
  {
    "id": 1,
    "name": "Netflix",
    "emoji": "🎬",
    "price": 799,
    "currency": "RUB",
    "billing_day": 15,
    "category_id": 2,
    "category_name": "Развлечения",
    "is_trial": false,
    "trial_end_date": null,
    "is_active": true
  }
]
```

---

#### `POST /api/subscriptions`

создать подписку.

**body:**

```json
{
  "name": "Netflix",
  "emoji": "🎬",
  "price": 799,
  "currency": "RUB",
  "billing_day": 15,
  "category_id": 2,
  "is_trial": false,
  "trial_end_date": null
}
```

> на free-плане максимум 10 подписок. при превышении — `403`.

---

#### `PUT /api/subscriptions/:id`

обновить подписку. body аналогичен созданию (все поля опциональны).

---

#### `DELETE /api/subscriptions/:id`

удалить подписку.

---

### categories

#### `GET /api/categories`

получить все категории пользователя.

#### `POST /api/categories`

создать категорию.

**body:**

```json
{
  "name": "Развлечения",
  "emoji": "🎬"
}
```

#### `DELETE /api/categories/:id`

удалить категорию.

---

### stats

#### `GET /api/stats`

статистика расходов.

**ответ `200`:**

```json
{
  "monthly_total": 1598,
  "quarterly_total": 4794,
  "yearly_total": 19176,
  "upcoming_payments": [
    {
      "name": "Netflix",
      "emoji": "🎬",
      "price": 799,
      "billing_day": 15,
      "days_left": 4
    }
  ],
  "by_category": [
    {
      "category_name": "Развлечения",
      "total": 1598,
      "count": 2
    }
  ]
}
```

---

### shared subscriptions

#### `GET /api/shared/available`

список доступных совместных подписок от других пользователей (только публичные профили).

**ответ `200`:**

```json
[
  {
    "id": 1,
    "subscription_name": "Netflix",
    "emoji": "🎬",
    "price_per_member": 200,
    "max_members": 4,
    "current_members": 2,
    "owner_name": "Арсений",
    "owner_telegram": "@senyer7",
    "description": "семейный план"
  }
]
```

---

#### `GET /api/shared/my`

мои совместные подписки (созданные мной) с участниками.

---

#### `POST /api/shared`

создать совместную подписку из существующей.

> требует pro-план.

**body:**

```json
{
  "subscription_id": 1,
  "max_members": 4,
  "price_per_member": 200,
  "description": "семейный план netflix"
}
```

---

#### `POST /api/shared/:id/join`

подать заявку на вступление в совместную подписку.

---

#### `PUT /api/shared/members/:memberId`

одобрить или отклонить заявку (только владелец).

**body:**

```json
{
  "status": "approved"
}
```

`status`: `approved` | `rejected`

---

#### `DELETE /api/shared/:id`

удалить совместную подписку (только владелец).

---

### export

> требует pro-план.

#### `GET /api/export/csv`

скачать подписки в формате csv (utf-8 с bom, для совместимости с excel).

#### `GET /api/export/json`

скачать подписки и статистику в формате json.

---

### payment

#### `GET /api/payment/plans`

доступные планы (публичный эндпоинт, auth не нужна).

**ответ `200`:**

```json
[
  {
    "id": "pro_monthly",
    "name": "Pro Monthly",
    "price": 199,
    "currency": "RUB",
    "period": "month"
  },
  {
    "id": "pro_yearly",
    "name": "Pro Yearly",
    "price": 1990,
    "currency": "RUB",
    "period": "year"
  }
]
```

---

#### `POST /api/payment/create`

создать платёж через юkassa.

**body:**

```json
{
  "plan_type": "pro_monthly"
}
```

`plan_type`: `pro_monthly` | `pro_yearly`

**ответ `200`:**

```json
{
  "payment_id": "2d5f3a...",
  "confirmation_url": "https://yookassa.ru/checkout/...",
  "amount": 199,
  "status": "pending"
}
```

---

#### `GET /api/payment/status/:paymentId`

проверить статус платежа.

---

#### `POST /api/payment/webhook`

вебхук от юkassa. подпись проверяется через sha256. вызывается юkassa автоматически — не нужно вызывать вручную.

---

#### `GET /api/payment/history`

история платежей пользователя.

---

### admin

защищены заголовком `X-Admin-Key: <ADMIN_SECRET>`.

#### `GET /api/admin/stats`

общая аналитика платформы.

#### `GET /api/admin/users`

список всех пользователей.

#### `GET /api/admin/users/:id`

детальная информация о пользователе с его подписками.

#### `POST /api/admin/users/:id/block`

заблокировать пользователя.

**body:**

```json
{
  "reason": "нарушение правил"
}
```

#### `POST /api/admin/users/:id/unblock`

разблокировать пользователя.

#### `PUT /api/admin/users/:id/plan`

изменить план пользователя.

**body:**

```json
{
  "plan": "pro",
  "plan_expires_at": "2027-01-01T00:00:00.000Z"
}
```

#### `DELETE /api/admin/users/:id`

удалить пользователя.

#### `PUT /api/admin/subscriptions/:id`

редактировать подписку любого пользователя.

#### `DELETE /api/admin/subscriptions/:id`

удалить подписку любого пользователя.

#### `POST /api/admin/users/:userId/subscriptions`

добавить подписку указанному пользователю.

---

### health

#### `GET /api/health`

проверка состояния сервера. auth не нужна.

**ответ `200`:**

```json
{
  "status": "ok"
}
```

---

## коды ошибок

| код | описание                                      |
| --- | --------------------------------------------- |
| 400 | невалидные данные в запросе                   |
| 401 | токен отсутствует или недействителен          |
| 403 | недостаточно прав (заблокирован, лимит плана) |
| 404 | ресурс не найден                              |
| 409 | конфликт (например, email уже занят)          |
| 429 | превышен лимит запросов (rate limiting)       |
| 500 | внутренняя ошибка сервера                     |

**формат ошибки:**

```json
{
  "error": "описание ошибки"
}
```

---

## лимиты запросов

- общий api: 100 запросов / 15 минут с одного ip
- эндпоинты `/api/auth/*`: 10 попыток / 1 час с одного ip

---

## лицензия

© 2026 ступников арсений сергеевич

по вопросам — [senyer7.ru](https://senyer7.ru)
