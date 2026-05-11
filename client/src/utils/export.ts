import { Subscription } from '../components/Dashboard/Dashboard';

export const exportToCSV = (subscriptions: Subscription[], filename = 'subscriptions.csv') => {
  // Создаем заголовки CSV
  const headers = ['Название', 'Цена', 'Валюта', 'День списания', 'Категория', 'Активна', 'Заметки'];

  // Формируем строки данных
  const rows = subscriptions.map(sub => [
    sub.name,
    sub.price.toString(),
    sub.currency,
    sub.billingDay.toString(),
    sub.categoryName || '-',
    sub.isActive ? 'Да' : 'Нет',
    sub.notes || '-'
  ]);

  // Объединяем в CSV формат
  const csvContent = [
    headers.join(','),
    ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
  ].join('\n');

  // Добавляем BOM для корректного отображения кириллицы в Excel
  const BOM = '\uFEFF';
  const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });

  // Создаем ссылку для скачивания
  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};

export const exportToJSON = (subscriptions: Subscription[], filename = 'subscriptions.json') => {
  const jsonContent = JSON.stringify(subscriptions, null, 2);
  const blob = new Blob([jsonContent], { type: 'application/json' });

  const link = document.createElement('a');
  const url = URL.createObjectURL(blob);

  link.setAttribute('href', url);
  link.setAttribute('download', filename);
  link.style.visibility = 'hidden';

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
};
