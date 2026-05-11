import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useState, useEffect } from 'react';
import styles from './Layout.module.css';

export const Layout = () => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [theme, setTheme] = useState<'light' | 'dark' | 'auto'>('auto');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme-preference') as 'light' | 'dark' | 'auto' || 'auto';
    setTheme(savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'auto' ? 'light' : theme === 'light' ? 'dark' : 'auto';
    setTheme(newTheme);
    localStorage.setItem('theme-preference', newTheme);

    if (newTheme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      document.documentElement.setAttribute('data-theme', prefersDark ? 'dark' : 'light');
    } else {
      document.documentElement.setAttribute('data-theme', newTheme);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getThemeIcon = () => {
    switch (theme) {
      case 'light': return '☀️';
      case 'dark': return '🌙';
      case 'auto': return '🌗';
    }
  };

  return (
    <div className={styles.layout}>
      <header className={styles.topBar}>
        <div className={styles.themeToggle} onClick={toggleTheme} title={`Тема: ${theme}`}>
          <span className={styles.themeIcon}>{getThemeIcon()}</span>
        </div>
      </header>

      <main className={styles.main}>
        <Outlet />
      </main>

      <nav className={styles.nav}>
        <NavLink
          to="/app"
          end
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
        >
          <span className={styles.navIcon}>🏠</span>
          <span className={styles.navLabel}>Главная</span>
        </NavLink>

        <NavLink
          to="/app/stats"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
        >
          <span className={styles.navIcon}>📊</span>
          <span className={styles.navLabel}>Статистика</span>
        </NavLink>

        <NavLink
          to="/app/shared"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
        >
          <span className={styles.navIcon}>👥</span>
          <span className={styles.navLabel}>Совместные</span>
        </NavLink>

        <NavLink
          to="/app/settings"
          className={({ isActive }) => `${styles.navItem} ${isActive ? styles.active : ''}`}
        >
          <span className={styles.navIcon}>⚙️</span>
          <span className={styles.navLabel}>Настройки</span>
        </NavLink>

        <button className={styles.navItem} onClick={handleLogout}>
          <span className={styles.navIcon}>🚪</span>
          <span className={styles.navLabel}>Выход</span>
        </button>
      </nav>
    </div>
  );
};
