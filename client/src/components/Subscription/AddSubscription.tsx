import { useState } from 'react';
import { api } from '../../api/client';
import { Category } from '../Dashboard/Dashboard';
import { Button, Input, EmojiPicker, Checkbox } from '../UI';
import styles from './AddSubscription.module.css';

interface AddSubscriptionProps {
  categories: Category[];
  onSuccess: () => void;
  onCategoryCreated: () => void;
}

export const AddSubscription = ({ categories, onSuccess, onCategoryCreated }: AddSubscriptionProps) => {
  const [name, setName] = useState('');
  const [emoji, setEmoji] = useState('📦');
  const [price, setPrice] = useState('');
  const [billingDay, setBillingDay] = useState(new Date().getDate().toString());
  const [categoryId, setCategoryId] = useState<string>('');
  const [newCategory, setNewCategory] = useState('');
  const [newCategoryEmoji, setNewCategoryEmoji] = useState('📁');
  const [showNewCategory, setShowNewCategory] = useState(false);

  // Триал
  const [isTrial, setIsTrial] = useState(false);
  const [trialEndDate, setTrialEndDate] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreateCategory = async () => {
    if (!newCategory.trim()) return;

    try {
      const data = await api.post('/categories', {
        name: newCategory,
        emoji: newCategoryEmoji,
      });
      setCategoryId(data.category.id.toString());
      setShowNewCategory(false);
      setNewCategory('');
      onCategoryCreated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка создания категории');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      await api.post('/subscriptions', {
        name,
        emoji,
        price: isTrial ? 0 : parseFloat(price),
        billingDay: parseInt(billingDay),
        categoryId: categoryId ? parseInt(categoryId) : null,
        isTrial,
        trialEndDate: isTrial && trialEndDate ? trialEndDate : null,
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка добавления');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={styles.form}>
      <Input
        label="Название"
        placeholder="Netflix, Spotify..."
        value={name}
        onChange={e => setName(e.target.value)}
        required
      />

      <EmojiPicker
        label="Иконка"
        value={emoji}
        onChange={setEmoji}
      />

      <Checkbox
        label="Это пробный период (триал)"
        checked={isTrial}
        onChange={e => setIsTrial(e.target.checked)}
      />

      {isTrial ? (
        <Input
          label="Дата окончания триала"
          type="date"
          value={trialEndDate}
          onChange={e => setTrialEndDate(e.target.value)}
          min={new Date().toISOString().split('T')[0]}
          required
        />
      ) : (
        <div className={styles.row}>
          <Input
            label="Цена (₽)"
            type="number"
            placeholder="999"
            value={price}
            onChange={e => setPrice(e.target.value)}
            min="0"
            step="0.01"
            required
          />

          <Input
            label="День оплаты"
            type="number"
            placeholder="1-31"
            value={billingDay}
            onChange={e => setBillingDay(e.target.value)}
            min="1"
            max="31"
            required
          />
        </div>
      )}

      <div className={styles.categorySection}>
        <label className={styles.label}>Категория</label>

        {!showNewCategory ? (
          <div className={styles.categorySelect}>
            <select
              className={styles.select}
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
            >
              <option value="">Без категории</option>
              {categories.map(cat => (
                <option key={cat.id} value={cat.id}>
                  {cat.emoji} {cat.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={styles.newCatBtn}
              onClick={() => setShowNewCategory(true)}
            >
              + Новая
            </button>
          </div>
        ) : (
          <div className={styles.newCategory}>
            <div className={styles.newCategoryInputs}>
              <EmojiPicker
                value={newCategoryEmoji}
                onChange={setNewCategoryEmoji}
              />
              <Input
                placeholder="Название категории"
                value={newCategory}
                onChange={e => setNewCategory(e.target.value)}
              />
            </div>
            <div className={styles.newCategoryButtons}>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setShowNewCategory(false)}
              >
                Отмена
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleCreateCategory}
              >
                Создать
              </Button>
            </div>
          </div>
        )}
      </div>

      {error && <p className={styles.error}>{error}</p>}

      <Button type="submit" fullWidth disabled={isLoading}>
        {isLoading ? 'Добавление...' : 'Добавить'}
      </Button>
    </form>
  );
};
