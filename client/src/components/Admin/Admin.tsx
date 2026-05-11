import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input } from "../UI";
import { adminApi } from "../../api/admin";
import styles from "./Admin.module.css";

interface AdminStats {
  overview: {
    totalUsers: number;
    totalSubscriptions: number;
    activeSubscriptions: number;
    totalMonthlyAmount: number;
    avgPerUser: string;
    totalCategories: number;
  };
  topSubscriptions: {
    name: string;
    count: number;
    avgPrice: string;
  }[];
  recentRegistrations: {
    date: string;
    count: number;
  }[];
}

interface User {
  id: number;
  email: string;
  name: string;
  emoji: string;
  createdAt: string;
  subscriptionCount: number;
  totalMonthly: number;
  plan?: string;
  isBlocked?: boolean;
  blockedReason?: string;
}

interface UserDetail {
  user: {
    id: number;
    email: string;
    name: string;
    emoji: string;
    telegram: string;
    vk: string;
    bio: string;
    plan: string;
    planExpiresAt: string;
    isBlocked: boolean;
    blockedReason: string;
    isLookingForShare: boolean;
    isPublic: boolean;
    createdAt: string;
  };
  subscriptions: Subscription[];
}

interface Subscription {
  id: number;
  name: string;
  emoji: string;
  price: number;
  billingDay: number;
  isActive: boolean;
  isTrial: boolean;
}

const ADMIN_KEY_STORAGE = "admin_key";

export const Admin = () => {
  const navigate = useNavigate();
  const [adminKey, setAdminKey] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [activeTab, setActiveTab] = useState<"overview" | "users">("overview");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  useEffect(() => {
    const savedKey = localStorage.getItem(ADMIN_KEY_STORAGE);
    if (savedKey) {
      setAdminKey(savedKey);
      authenticate(savedKey);
    }
  }, []);

  const authenticate = async (key: string) => {
    setIsLoading(true);
    setError("");

    try {
      const data = await adminApi.get("/admin/stats", key);
      setStats(data);
      setIsAuthenticated(true);
      localStorage.setItem(ADMIN_KEY_STORAGE, key);

      // Загрузим пользователей
      const usersData = await adminApi.get("/admin/users", key);
      setUsers(usersData.users);
    } catch (err) {
      setError("Неверный ключ доступа");
      localStorage.removeItem(ADMIN_KEY_STORAGE);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    authenticate(adminKey);
  };

  const handleLogout = () => {
    localStorage.removeItem(ADMIN_KEY_STORAGE);
    setIsAuthenticated(false);
    setAdminKey("");
    setStats(null);
  };

  const loadUserDetail = async (userId: number) => {
    setIsLoading(true);
    try {
      const data = await adminApi.get(`/admin/users/${userId}`, adminKey);
      setSelectedUser(data);
      setShowUserModal(true);
    } catch (err) {
      setError("Не удалось загрузить пользователя");
    } finally {
      setIsLoading(false);
    }
  };

  const updateUserPlan = async (
    userId: number,
    plan: string,
    expiresAt: string | null,
  ) => {
    try {
      await adminApi.put(`/admin/users/${userId}/plan`, adminKey, {
        plan,
        expiresAt,
      });
      alert("Тариф обновлён");
      loadUserDetail(userId);
    } catch (err) {
      alert("Ошибка обновления тарифа");
    }
  };

  const toggleUserBlock = async (
    userId: number,
    isBlocked: boolean,
    reason?: string,
  ) => {
    try {
      const endpoint = isBlocked ? "block" : "unblock";
      await adminApi.post(`/admin/users/${userId}/${endpoint}`, adminKey, {
        reason,
      });
      alert(
        isBlocked ? "Пользователь заблокирован" : "Пользователь разблокирован",
      );
      loadUserDetail(userId);
    } catch (err) {
      alert("Ошибка изменения статуса");
    }
  };

  const updateSubscription = async (
    subId: number,
    updates: Partial<Subscription>,
  ) => {
    try {
      await adminApi.put(`/admin/subscriptions/${subId}`, adminKey, updates);
      alert("Подписка обновлена");
      if (selectedUser) {
        loadUserDetail(selectedUser.user.id);
      }
    } catch (err) {
      alert("Ошибка обновления подписки");
    }
  };

  const deleteSubscription = async (subId: number) => {
    if (!confirm("Удалить подписку?")) return;

    try {
      await adminApi.delete(`/admin/subscriptions/${subId}`, adminKey);
      alert("Подписка удалена");
      if (selectedUser) {
        loadUserDetail(selectedUser.user.id);
      }
    } catch (err) {
      alert("Ошибка удаления подписки");
    }
  };

  if (!isAuthenticated) {
    return (
      <div className={styles.loginContainer}>
        <div className={styles.loginCard}>
          <h1 className={styles.loginTitle}>Админ-панель</h1>
          <p className={styles.loginSubtitle}>SenyerCraftSub</p>

          <form onSubmit={handleLogin} className={styles.loginForm}>
            <Input
              type="password"
              label="Ключ доступа"
              placeholder="Введите секретный ключ"
              value={adminKey}
              onChange={(e) => setAdminKey(e.target.value)}
              required
            />

            {error && <p className={styles.error}>{error}</p>}

            <Button type="submit" fullWidth disabled={isLoading}>
              {isLoading ? "Проверка..." : "Войти"}
            </Button>
          </form>

          <button className={styles.backLink} onClick={() => navigate("/")}>
            ← Вернуться на главную
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>Админ-панель</h1>
          <p className={styles.subtitle}>SenyerCraftSub · Статистика сервиса</p>
        </div>
        <Button variant="ghost" onClick={handleLogout}>
          Выйти
        </Button>
      </header>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "overview" ? styles.active : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          Обзор
        </button>
        <button
          className={`${styles.tab} ${activeTab === "users" ? styles.active : ""}`}
          onClick={() => setActiveTab("users")}
        >
          Пользователи ({stats?.overview.totalUsers})
        </button>
      </div>

      {activeTab === "overview" && stats && (
        <div className={styles.content}>
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>👥</span>
              <span className={styles.statValue}>
                {stats.overview.totalUsers}
              </span>
              <span className={styles.statLabel}>Пользователей</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>📦</span>
              <span className={styles.statValue}>
                {stats.overview.activeSubscriptions}
              </span>
              <span className={styles.statLabel}>Активных подписок</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>💰</span>
              <span className={styles.statValue}>
                {stats.overview.totalMonthlyAmount.toLocaleString("ru-RU")} ₽
              </span>
              <span className={styles.statLabel}>Общий оборот/мес</span>
            </div>
            <div className={styles.statCard}>
              <span className={styles.statIcon}>📊</span>
              <span className={styles.statValue}>
                {stats.overview.avgPerUser} ₽
              </span>
              <span className={styles.statLabel}>Средний чек</span>
            </div>
          </div>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Топ подписок</h2>
            <div className={styles.topList}>
              {stats.topSubscriptions.map((sub, index) => (
                <div key={index} className={styles.topItem}>
                  <span className={styles.topRank}>#{index + 1}</span>
                  <span className={styles.topName}>{sub.name}</span>
                  <span className={styles.topCount}>{sub.count} шт.</span>
                  <span className={styles.topPrice}>~{sub.avgPrice} ₽</span>
                </div>
              ))}
              {stats.topSubscriptions.length === 0 && (
                <p className={styles.empty}>Пока нет данных</p>
              )}
            </div>
          </section>

          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Регистрации за 7 дней</h2>
            <div className={styles.recentList}>
              {stats.recentRegistrations.map((item, index) => (
                <div key={index} className={styles.recentItem}>
                  <span className={styles.recentDate}>
                    {new Date(item.date).toLocaleDateString("ru-RU")}
                  </span>
                  <span className={styles.recentCount}>+{item.count}</span>
                </div>
              ))}
              {stats.recentRegistrations.length === 0 && (
                <p className={styles.empty}>Нет новых регистраций</p>
              )}
            </div>
          </section>
        </div>
      )}

      {activeTab === "users" && (
        <div className={styles.content}>
          <div className={styles.usersTable}>
            <div className={styles.tableHeader}>
              <span>Пользователь</span>
              <span>Подписок</span>
              <span>Сумма/мес</span>
              <span>Дата рег.</span>
            </div>
            {users.map((user) => (
              <div
                key={user.id}
                className={styles.tableRow}
                onClick={() => loadUserDetail(user.id)}
                style={{ cursor: "pointer" }}
              >
                <div className={styles.userInfo}>
                  <span className={styles.userEmoji}>{user.emoji}</span>
                  <div>
                    <span className={styles.userName}>
                      {user.name}
                      {user.isBlocked && (
                        <span style={{ color: "red", marginLeft: "8px" }}>
                          🚫
                        </span>
                      )}
                    </span>
                    <span className={styles.userEmail}>{user.email}</span>
                  </div>
                </div>
                <span className={styles.userSubs}>
                  {user.subscriptionCount}
                </span>
                <span className={styles.userTotal}>
                  {user.totalMonthly.toLocaleString("ru-RU")} ₽
                </span>
                <span className={styles.userDate}>
                  {new Date(user.createdAt).toLocaleDateString("ru-RU")}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <footer className={styles.footer}>
        © 2026 SenyerCraftSub · Ступников Арсений
      </footer>

      {/* Модальное окно с деталями пользователя */}
      {showUserModal && selectedUser && (
        <div className={styles.modal} onClick={() => setShowUserModal(false)}>
          <div
            className={styles.modalContent}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.modalHeader}>
              <h2>
                {selectedUser.user.emoji} {selectedUser.user.name}
              </h2>
              <button
                onClick={() => setShowUserModal(false)}
                className={styles.closeBtn}
              >
                ✕
              </button>
            </div>

            <div className={styles.modalBody}>
              <div className={styles.userDetails}>
                <p>
                  <strong>Email:</strong> {selectedUser.user.email}
                </p>
                <p>
                  <strong>Тариф:</strong> {selectedUser.user.plan}
                </p>
                {selectedUser.user.planExpiresAt && (
                  <p>
                    <strong>Истекает:</strong>{" "}
                    {new Date(
                      selectedUser.user.planExpiresAt,
                    ).toLocaleDateString("ru-RU")}
                  </p>
                )}
                <p>
                  <strong>Telegram:</strong> {selectedUser.user.telegram || "—"}
                </p>
                <p>
                  <strong>VK:</strong> {selectedUser.user.vk || "—"}
                </p>
                <p>
                  <strong>Статус:</strong>{" "}
                  {selectedUser.user.isBlocked ? (
                    <span style={{ color: "red" }}>
                      Заблокирован ({selectedUser.user.blockedReason})
                    </span>
                  ) : (
                    <span style={{ color: "green" }}>Активен</span>
                  )}
                </p>
              </div>

              <div className={styles.adminActions}>
                <h3>Управление тарифом</h3>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  <Button
                    variant="ghost"
                    onClick={() =>
                      updateUserPlan(selectedUser.user.id, "free", null)
                    }
                  >
                    Free
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const expires = new Date();
                      expires.setMonth(expires.getMonth() + 1);
                      updateUserPlan(
                        selectedUser.user.id,
                        "pro",
                        expires.toISOString(),
                      );
                    }}
                  >
                    Pro (1 мес)
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const expires = new Date();
                      expires.setFullYear(expires.getFullYear() + 1);
                      updateUserPlan(
                        selectedUser.user.id,
                        "pro",
                        expires.toISOString(),
                      );
                    }}
                  >
                    Pro (1 год)
                  </Button>
                </div>

                <h3 style={{ marginTop: "24px" }}>Блокировка</h3>
                <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
                  {selectedUser.user.isBlocked ? (
                    <Button
                      onClick={() =>
                        toggleUserBlock(selectedUser.user.id, false)
                      }
                    >
                      Разблокировать
                    </Button>
                  ) : (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        const reason = prompt("Причина блокировки:");
                        if (reason)
                          toggleUserBlock(selectedUser.user.id, true, reason);
                      }}
                    >
                      Заблокировать
                    </Button>
                  )}
                </div>
              </div>

              <div className={styles.subscriptionsList}>
                <h3>Подписки ({selectedUser.subscriptions.length})</h3>
                {selectedUser.subscriptions.map((sub) => (
                  <div key={sub.id} className={styles.subItem}>
                    <div className={styles.subInfo}>
                      <span className={styles.subEmoji}>{sub.emoji}</span>
                      <div>
                        <strong>{sub.name}</strong>
                        <p style={{ fontSize: "14px", color: "#666" }}>
                          {sub.price} ₽ · День: {sub.billingDay}
                          {!sub.isActive && " · Неактивна"}
                          {sub.isTrial && " · Триал"}
                        </p>
                      </div>
                    </div>
                    <div className={styles.subActions}>
                      <button
                        onClick={() =>
                          updateSubscription(sub.id, {
                            isActive: !sub.isActive,
                          })
                        }
                        className={styles.btnSmall}
                      >
                        {sub.isActive ? "Деактивировать" : "Активировать"}
                      </button>
                      <button
                        onClick={() => deleteSubscription(sub.id)}
                        className={styles.btnSmallDanger}
                      >
                        Удалить
                      </button>
                    </div>
                  </div>
                ))}

                {selectedUser.subscriptions.length === 0 && (
                  <p style={{ color: "#999", marginTop: "12px" }}>
                    Нет подписок
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
