import { useState } from 'react';
import styles from './EmojiPicker.module.css';

const EMOJI_LIST = [
  // Лица
  '😊', '😎', '🤓', '😇', '🥳', '🤩', '😴', '🤔',
  // Сервисы
  '📺', '🎬', '🎵', '🎮', '📱', '💻', '☁️', '📧',
  // Деньги
  '💰', '💳', '🏦', '📊', '📈', '💎', '🪙', '💵',
  // Спорт и хобби
  '🏃', '🎯', '📚', '🎨', '✈️', '🏠', '🚗', '🍕',
  // Технологии
  '🔒', '⚡', '🔥', '✨', '💡', '🛠️', '📦', '🎁',
];

interface EmojiPickerProps {
  value: string;
  onChange: (emoji: string) => void;
  label?: string;
}

export const EmojiPicker = ({ value, onChange, label }: EmojiPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className={styles.wrapper}>
      {label && <label className={styles.label}>{label}</label>}
      <div className={styles.container}>
        <button
          type="button"
          className={styles.trigger}
          onClick={() => setIsOpen(!isOpen)}
        >
          <span className={styles.emoji}>{value}</span>
          <span className={styles.arrow}>{isOpen ? '▲' : '▼'}</span>
        </button>

        {isOpen && (
          <div className={styles.dropdown}>
            <div className={styles.grid}>
              {EMOJI_LIST.map(emoji => (
                <button
                  key={emoji}
                  type="button"
                  className={`${styles.option} ${value === emoji ? styles.selected : ''}`}
                  onClick={() => {
                    onChange(emoji);
                    setIsOpen(false);
                  }}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
