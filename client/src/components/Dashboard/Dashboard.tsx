import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../api/client";
import { SubscriptionCard } from "./SubscriptionCard";
import { AddSubscription } from "../Subscription/AddSubscription";
import { Button, Modal, Input, SubscriptionCardSkeleton } from "../UI";
import styles from "./Dashboard.module.css";

export interface Subscription {
  id: number;
  name: string;
  emoji: string;
  price: number;
  currency: string;
  billingDay: number;
  categoryId: number | null;
  categoryName?: string;
  notes: string;
  isActive: boolean;
}

export interface Category {
  id: number;
  name: string;
  emoji: string;
}

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "Доброе утро";
  if (hour >= 12 && hour < 18) return "Добрый день";
  if (hour >= 18 && hour < 22) return "Добрый вечер";
  return "Доброй ночи";
};

type SortType = 'name' | 'price' | 'date' | 'none';

export const Dashboard = () => {
  const { user } = useAuth();
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortType>('none');

  const loadData = async () => {
    try {
      const [subsData, catsData] = await Promise.all([
        api.get("/subscriptions"),
        api.get("/categories"),
      ]);
      setSubscriptions(subsData.subscriptions);
      setCategories(catsData.categories);
    } catch (error) {
      console.error("Ошибка загрузки:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Фильтрация по категории
  let filteredSubscriptions = selectedCategory
    ? subscriptions.filter((s) => s.categoryId === selectedCategory)
    : subscriptions;

  // Поиск
  if (searchQuery.trim()) {
    filteredSubscriptions = filteredSubscriptions.filter((s) =>
      s.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }

  // Сортировка
  if (sortBy !== 'none') {
    filteredSubscriptions = [...filteredSubscriptions].sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name, 'ru');
        case 'price':
          return b.price - a.price; // От дорогих к дешевым
        case 'date':
          return a.billingDay - b.billingDay; // Ближайшие первыми
        default:
          return 0;
      }
    });
  }

  const activeSubscriptions = filteredSubscriptions.filter((s) => s.isActive);
  const totalMonthly = subscriptions.filter(s => s.isActive).reduce((sum, s) => sum + s.price, 0);

  const handleAddSuccess = () => {
    setIsAddModalOpen(false);
    loadData();
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/subscriptions/${id}`);
      loadData();
    } catch (error) {
      console.error("Ошибка удаления:", error);
    }
  };

  const skeletonCount = 3;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.greeting}>
          {getGreeting()}, {user?.name}
          <span className={styles.emoji}>{user?.emoji}</span>
        </h1>
        <p className={styles.summary}>
          Всего в месяц:{" "}
          <strong>{totalMonthly.toLocaleString("ru-RU")} ₽</strong>
        </p>
      </header>

      {/* Поиск и сортировка */}
      <div className={styles.controls}>
        <Input
          placeholder="🔍 Поиск подписок..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={styles.searchInput}
        />
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortType)}
          className={styles.sortSelect}
        >
          <option value="none">По умолчанию</option>
          <option value="name">По названию А-Я</option>
          <option value="price">По цене ↓</option>
          <option value="date">По дате платежа</option>
        </select>
      </div>

      {/* Фильтры категорий */}
      {categories.length > 0 && (
        <div className={styles.filters}>
          <button
            className={`${styles.filter} ${!selectedCategory ? styles.active : ""}`}
            onClick={() => setSelectedCategory(null)}
          >
            Все
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`${styles.filter} ${selectedCategory === cat.id ? styles.active : ""}`}
              onClick={() => setSelectedCategory(cat.id)}
            >
              {cat.emoji} {cat.name}
            </button>
          ))}
        </div>
      )}

      <div className={styles.list}>
        {isLoading ? (
          // Скелетоны загрузки
          Array.from({ length: skeletonCount }).map((_, i) => (
            <SubscriptionCardSkeleton key={i} />
          ))
        ) : activeSubscriptions.length === 0 ? (
          <div className={styles.empty}>
            <span className={styles.emptyEmoji}>
              {searchQuery ? "🔍" : "📭"}
            </span>
            <p>
              {searchQuery
                ? "Ничего не найдено"
                : "Пока нет подписок"}
            </p>
            <p className={styles.emptyHint}>
              {searchQuery
                ? `По запросу "${searchQuery}"`
                : "Добавьте первую подписку"}
            </p>
          </div>
        ) : (
          activeSubscriptions.map((sub) => (
            <SubscriptionCard
              key={sub.id}
              subscription={sub}
              onDelete={() => handleDelete(sub.id)}
              onUpdate={loadData}
            />
          ))
        )}
      </div>

      <Button
        className={styles.addButton}
        onClick={() => setIsAddModalOpen(true)}
        size="lg"
      >
        + Добавить подписку
      </Button>

      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Новая подписка"
      >
        <AddSubscription
          categories={categories}
          onSuccess={handleAddSuccess}
          onCategoryCreated={loadData}
        />
      </Modal>
    </div>
  );
};
