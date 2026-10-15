import dotenv from "dotenv"
import { Pool } from 'pg'

dotenv.config();

// получаем данные  из .env
const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
});

// Проверяем подключение
pool.query('SELECT NOW()')
  .then(result => {
    console.log('PostgreSQL подключён:', result.rows[0]);
  })
  .catch(error => {
    console.error('Ошибка подключения:', error.message);
  });

module.exports = pool;
