// scripts/siapkan-db-uji.js
// Membuat ulang basis data uji dari berkas SQL proyek. Dipakai di komputer
// praktikum dan di GitHub Actions dengan perintah: npm run db:uji
require('dotenv').config({ quiet: true });
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');

async function main() {
  const namaDb = process.env.DB_NAME_TEST;
  if (!namaDb || namaDb === process.env.DB_NAME) {
    throw new Error('DB_NAME_TEST wajib diisi dan harus berbeda dari DB_NAME');
  }

  const koneksi = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    multipleStatements: true,
  });

  await koneksi.query(`DROP DATABASE IF EXISTS \`${namaDb}\``);
  await koneksi.query(`CREATE DATABASE \`${namaDb}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
  await koneksi.query(`USE \`${namaDb}\``);

  for (const berkas of ['inventaris.sql', 'modul11.sql']) {
    const sql = fs.readFileSync(path.join(__dirname, '..', 'database', berkas), 'utf8');
    await koneksi.query(sql);
    console.log(`Diimpor: database/${berkas}`);
  }

  const [[{ jumlah, stok }]] = await koneksi.query(
    'SELECT COUNT(*) AS jumlah, SUM(stok) AS stok FROM barang'
  );
  console.log(`Basis data uji ${namaDb} siap: ${jumlah} barang, total stok ${stok}`);
  await koneksi.end();
}

main().catch((err) => {
  console.error('Gagal menyiapkan basis data uji:', err.message);
  process.exit(1);
});
