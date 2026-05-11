import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button, Input, EmojiPicker, Checkbox } from '../UI';
import styles from './Auth.module.css';

export const Register = () => {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emoji, setEmoji] = useState('😊');
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!consent) {
      setError('Необходимо согласие на обработку персональных данных');
      return;
    }

    setIsLoading(true);

    try {
      await register(email, password, name, emoji, consent);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <h1 className={styles.title}>Регистрация</h1>
        <p className={styles.subtitle}>Создайте аккаунт</p>

        <form onSubmit={handleSubmit} className={styles.form}>
          <Input
            type="text"
            label="Имя"
            placeholder="Арсений"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />

          <Input
            type="email"
            label="Email"
            placeholder="email@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <Input
            type="password"
            label="Пароль"
            placeholder="Минимум 8 символов, включая цифру"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={8}
            required
          />

          <EmojiPicker
            label="Ваш аватар"
            value={emoji}
            onChange={setEmoji}
          />

          <Checkbox
            label="Я даю согласие на обработку персональных данных в соответствии с Федеральным законом №152-ФЗ «О персональных данных»"
            checked={consent}
            onChange={e => setConsent(e.target.checked)}
          />

          {error && <p className={styles.error}>{error}</p>}

          <Button type="submit" fullWidth disabled={isLoading}>
            {isLoading ? 'Регистрация...' : 'Зарегистрироваться'}
          </Button>
        </form>

        <p className={styles.footer}>
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>

        <Link to="/privacy" className={styles.privacy}>
          Политика конфиденциальности
        </Link>
      </div>
    </div>
  );
};
