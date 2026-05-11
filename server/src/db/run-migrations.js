import pg from 'pg';
import dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

async function runMigrations() {
  const client = await pool.connect();

  try {
    console.log('🔄 Запуск миграций...\n');

    const migrationsPath = join(__dirname, 'migrations.sql');
    const sql = readFileSync(migrationsPath, 'utf8');

    // Разбиваем на отдельные команды
    const commands = sql
      .split(';')
      .map(cmd => cmd.trim())
      .filter(cmd => cmd && !cmd.startsWith('--'));

    for (const command of commands) {
      if (command) {
        try {
          await client.query(command);
          // Показываем первые 50 символов команды
          const preview = command.replace(/\s+/g, ' ').substring(0, 60);
          console.log(`✅ ${preview}...`);
        } catch (err) {
          // Игнорируем ошибки "уже существует"
          if (err.code === '42701' || err.code === '42P07') {
            console.log(`⏭️  Пропущено (уже существует): ${command.substring(0, 40)}...`);
          } else {
            console.error(`❌ Ошибка: ${err.message}`);
          }
        }
      }
    }

    console.log('\n✅ Миграции завершены!');

  } finally {
    client.release();
    await pool.end();
  }
}

runMigrations().catch(err => {
  console.error('❌ Ошибка миграций:', err);
  process.exit(1);
});
