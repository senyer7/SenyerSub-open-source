-- SenyerSub Database Schema
-- PostgreSQL
-- © 2026 Ступников Арсений Сергеевич

-- Удаление существующих таблиц (для пересоздания)
DROP TABLE IF EXISTS exports CASCADE;
DROP TABLE IF EXISTS shared_members CASCADE;
DROP TABLE IF EXISTS shared_subscriptions CASCADE;
DROP TABLE IF EXISTS payments CASCADE;
DROP TABLE IF EXISTS subscriptions CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- ========================================
-- Пользователи
-- ========================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100) NOT NULL,
    emoji VARCHAR(10) DEFAULT '😊',
    notify_days INTEGER DEFAULT 3,

    -- Профиль для совместных подписок
    telegram VARCHAR(100),
    vk VARCHAR(100),
    bio TEXT,
    is_looking_for_share BOOLEAN DEFAULT FALSE,
    is_public BOOLEAN DEFAULT FALSE,

    -- Тариф
    plan VARCHAR(20) DEFAULT 'free',
    plan_expires_at TIMESTAMP,

    -- Модерация
    is_blocked BOOLEAN DEFAULT FALSE,
    blocked_reason TEXT,

    -- 152-ФЗ
    consent_pd BOOLEAN DEFAULT FALSE,
    consent_date TIMESTAMP,

    created_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- Категории (пользовательские)
-- ========================================
CREATE TABLE categories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(50) NOT NULL,
    emoji VARCHAR(10) DEFAULT '📁',
    created_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- Подписки
-- ========================================
CREATE TABLE subscriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    emoji VARCHAR(10) DEFAULT '📦',
    price DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'RUB',
    billing_day INTEGER CHECK (billing_day BETWEEN 1 AND 31),
    category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
    notes TEXT,

    -- Триал
    is_trial BOOLEAN DEFAULT FALSE,
    trial_end_date DATE,

    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- Совместные подписки
-- ========================================
CREATE TABLE shared_subscriptions (
    id SERIAL PRIMARY KEY,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    max_members INTEGER DEFAULT 4,
    price_per_member DECIMAL(10,2),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Участники совместных подписок
CREATE TABLE shared_members (
    id SERIAL PRIMARY KEY,
    shared_subscription_id INTEGER REFERENCES shared_subscriptions(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected
    joined_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(shared_subscription_id, user_id)
);

-- ========================================
-- История платежей
-- ========================================
CREATE TABLE payments (
    id SERIAL PRIMARY KEY,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
    amount DECIMAL(10,2) NOT NULL,
    paid_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- Экспорт данных
-- ========================================
CREATE TABLE exports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    file_path VARCHAR(500),
    format VARCHAR(10) DEFAULT 'csv',
    created_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- 1. Триалы подписок
-- ========================================
ALTER TABLE subscriptions
ADD COLUMN IF NOT EXISTS is_trial BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS trial_end_date DATE;

-- ========================================
-- 2. Профиль пользователя (соцсети)
-- ========================================
ALTER TABLE users
ADD COLUMN IF NOT EXISTS telegram VARCHAR(100),
ADD COLUMN IF NOT EXISTS vk VARCHAR(100),
ADD COLUMN IF NOT EXISTS bio TEXT,
ADD COLUMN IF NOT EXISTS is_looking_for_share BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_public BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS is_blocked BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS blocked_reason TEXT;

-- ========================================
-- 3. Совместные подписки
-- ========================================
CREATE TABLE IF NOT EXISTS shared_subscriptions (
    id SERIAL PRIMARY KEY,
    subscription_id INTEGER REFERENCES subscriptions(id) ON DELETE CASCADE,
    owner_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    max_members INTEGER DEFAULT 4,
    price_per_member DECIMAL(10,2),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Участники совместных подписок
CREATE TABLE IF NOT EXISTS shared_members (
    id SERIAL PRIMARY KEY,
    shared_subscription_id INTEGER REFERENCES shared_subscriptions(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    status VARCHAR(20) DEFAULT 'pending', -- pending, approved, rejected
    joined_at TIMESTAMP DEFAULT NOW(),
    UNIQUE(shared_subscription_id, user_id)
);

-- Индексы
CREATE INDEX IF NOT EXISTS idx_shared_subscriptions_owner ON shared_subscriptions(owner_id);
CREATE INDEX IF NOT EXISTS idx_shared_members_user ON shared_members(user_id);
CREATE INDEX IF NOT EXISTS idx_users_looking_share ON users(is_looking_for_share) WHERE is_looking_for_share = TRUE;

-- ========================================
-- 4. Планы подписок (Pro/Семейный)
-- ========================================
ALTER TABLE users
ADD COLUMN IF NOT EXISTS plan VARCHAR(20) DEFAULT 'free',
ADD COLUMN IF NOT EXISTS plan_expires_at TIMESTAMP;

-- ========================================
-- 5. Экспорт истории
-- ========================================
CREATE TABLE IF NOT EXISTS exports (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    file_path VARCHAR(500),
    format VARCHAR(10) DEFAULT 'csv',
    created_at TIMESTAMP DEFAULT NOW()
);

-- ========================================
-- Миграция: Система оплаты
-- ========================================

-- Таблица транзакций оплаты
CREATE TABLE IF NOT EXISTS payment_transactions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    yookassa_payment_id VARCHAR(100) UNIQUE,
    amount DECIMAL(10,2) NOT NULL,
    plan_type VARCHAR(50), -- pro_monthly, pro_yearly
    status VARCHAR(50) DEFAULT 'pending', -- pending, succeeded, canceled
    created_at TIMESTAMP DEFAULT NOW()
);

-- Индексы
CREATE INDEX IF NOT EXISTS idx_payment_transactions_user ON payment_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_yookassa ON payment_transactions(yookassa_payment_id);
CREATE INDEX IF NOT EXISTS idx_payment_transactions_status ON payment_transactions(status);

-- Таблица для хранения лимитов free плана
CREATE TABLE IF NOT EXISTS plan_limits (
    id SERIAL PRIMARY KEY,
    plan_name VARCHAR(20) NOT NULL,
    max_subscriptions INTEGER DEFAULT 10,
    can_share BOOLEAN DEFAULT FALSE,
    can_export BOOLEAN DEFAULT FALSE
);

-- Вставка дефолтных лимитов
INSERT INTO plan_limits (plan_name, max_subscriptions, can_share, can_export)
VALUES
    ('free', 10, FALSE, FALSE),
    ('pro', 999999, TRUE, TRUE)
ON CONFLICT DO NOTHING;


-- ========================================
-- Индексы для производительности
-- ========================================
CREATE INDEX idx_subscriptions_user_id ON subscriptions(user_id);
CREATE INDEX idx_subscriptions_billing_day ON subscriptions(billing_day);
CREATE INDEX idx_subscriptions_trial ON subscriptions(is_trial, trial_end_date) WHERE is_trial = TRUE;
CREATE INDEX idx_categories_user_id ON categories(user_id);
CREATE INDEX idx_payments_subscription_id ON payments(subscription_id);
CREATE INDEX idx_shared_subscriptions_owner ON shared_subscriptions(owner_id);
CREATE INDEX idx_shared_members_user ON shared_members(user_id);
CREATE INDEX idx_users_looking_share ON users(is_looking_for_share) WHERE is_looking_for_share = TRUE;
CREATE INDEX idx_users_public ON users(is_public) WHERE is_public = TRUE;
