import { useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

const getAutoTheme = (): Theme => {
  const hour = new Date().getHours();
  return hour >= 6 && hour < 20 ? 'light' : 'dark';
};

export const useTheme = () => {
  const [theme, setTheme] = useState<Theme>(getAutoTheme);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Проверяем время каждую минуту
  useEffect(() => {
    const interval = setInterval(() => {
      const autoTheme = getAutoTheme();
      setTheme(autoTheme);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  return { theme, setTheme, toggleTheme };
};
