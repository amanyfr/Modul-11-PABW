// config/db.js
// Pool koneksi MySQL. Seluruh controller memakai pool yang sama.
//
// Modul 11: basis data uji dipisahkan. Ketika NODE_ENV bernilai test (Vitest
// mengisinya otomatis), pool memakai DB_NAME_TEST sehingga pengujian tidak
// pernah menulis ke basis data aplikasi.
require('dotenv').config({ quiet: true });
const mysql = require('mysql2/promise');

const modeUji = process.env.NODE_ENV === 'test';
const namaDb = modeUji ? process.env.DB_NAME_TEST : process.env.DB_NAME;

if (modeUji && (!namaDb || namaDb === process.env.DB_NAME)) {
  throw new Error('DB_NAME_TEST wajib diisi dan harus berbeda dari DB_NAME');
}

const pool = mysql.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: namaDb,
  waitForConnections: true,
  connectionLimit: 10,
});

module.exports = pool;
