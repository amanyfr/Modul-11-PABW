// scripts/buat-api-key.js
// Membuat API Key baru untuk satu mitra. Kunci asli hanya ditampilkan sekali,
// sedangkan yang disimpan di tabel api_keys adalah hash SHA-256-nya.
// Pemakaian: node scripts/buat-api-key.js "Nama Mitra"
require('dotenv').config({ quiet: true });
const crypto = require('crypto');
const pool = require('../config/db');

async function main() {
  const namaMitra = process.argv[2];
  if (!namaMitra) {
    throw new Error('Nama mitra wajib diisi, contoh: node scripts/buat-api-key.js "Toko Mitra"');
  }

  const kunci = 'inv_' + crypto.randomBytes(24).toString('base64url');
  const hash = crypto.createHash('sha256').update(kunci).digest('hex');
  const prefix = kunci.slice(0, 12);

  await pool.execute(
    'INSERT INTO api_keys (nama_mitra, prefix, key_hash) VALUES (?, ?, ?)',
    [namaMitra, prefix, hash]
  );

  console.log(`Mitra   : ${namaMitra}`);
  console.log(`API Key : ${kunci}`);
  console.log('Simpan kunci di atas sekarang. Kunci ini tidak dapat ditampilkan lagi.');
  await pool.end();
}

main().catch(async (err) => {
  console.error(err.message);
  await pool.end();
  process.exit(1);
});
