import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import subscriptionsRoutes from "./routes/subscriptions.js";
import categoriesRoutes from "./routes/categories.js";
import statsRoutes from "./routes/stats.js";
import adminRoutes from "./routes/admin.js";
import sharedRoutes from "./routes/shared.js";
import exportRoutes from "./routes/export.js";
import paymentRoutes from "./routes/payment.js";
import { startScheduler } from "./services/scheduler.js";
import { verifyEmailConnection } from "./services/email.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Trust proxy для работы за Nginx
app.set('trust proxy', 1);

// ========================================
// Middleware
// ========================================

// CORS - безопасная настройка (ДОЛЖЕН быть первым, до helmet и rate limiter)
const corsOptions = {
  origin: process.env.CLIENT_URL || "http://localhost:3000",
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Admin-Key"],
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// ========================================
// Безопасность
// ========================================

// Helmet - защитные HTTP заголовки
app.use(
  helmet({
    contentSecurityPolicy: false, // отключаем для SPA
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

// Rate Limiting - защита от спама
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 минут
  max: 100, // макс 100 запросов с одного IP
  message: { error: "Слишком много запросов. Попробуйте позже." },
  standardHeaders: true,
  legacyHeaders: false,
  validate: { trustProxy: false }, // Отключаем валидацию proxy
});

// Строгий лимит для авторизации
const authLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 час
  max: 10, // макс 10 попыток входа
  message: { error: "Слишком много попыток входа. Попробуйте через час." },
  validate: { trustProxy: false }, // Отключаем валидацию proxy
});

app.use("/api/", limiter);
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
app.use(express.json({ limit: "10kb" })); // Ограничение размера тела запроса

// Логирование запросов
app.use((req, res, next) => {
  console.log(`${new Date().toISOString()} ${req.method} ${req.path}`);
  next();
});

// ========================================
// Маршруты API
// ========================================
app.use("/api/auth", authRoutes);
app.use("/api/subscriptions", subscriptionsRoutes);
app.use("/api/categories", categoriesRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/shared", sharedRoutes);
app.use("/api/export", exportRoutes);
app.use("/api/payment", paymentRoutes);

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// Обработка 404
app.use((req, res) => {
  res.status(404).json({ error: "Маршрут не найден" });
});

// Глобальный обработчик ошибок
app.use((err, req, res, next) => {
  console.error("Ошибка сервера:", err);
  res.status(500).json({ error: "Внутренняя ошибка сервера" });
});

// ========================================
// Запуск сервера
// ========================================
app.listen(PORT, async () => {
  console.log(`
╔════════════════════════════════════════╗
║           SenyerSub Server             ║
║   © 2026 Ступников Арсений Сергеевич   ║
╠════════════════════════════════════════╣
║  🚀 Сервер запущен на порту ${PORT}        ║
║  🔒 Rate limiting включён              ║
║  🛡️  Helmet защита активна              ║
╚════════════════════════════════════════╝
  `);

  // Проверка SMTP
  await verifyEmailConnection();

  // Запуск планировщика напоминаний
  startScheduler();
});
