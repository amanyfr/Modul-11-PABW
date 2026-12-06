// server.js
// Titik masuk aplikasi. Koneksi basis data diperiksa lebih dahulu, baru server
// dinyalakan, sehingga kesalahan kredensial terlihat sejak awal.
const app = require('./app');
const pool = require('./config/db');

const PORT = Number(process.env.PORT) || 3000;

async function mulai() {
  try {
    await pool.query('SELECT 1');
    console.log('Koneksi basis data berhasil');
    app.listen(PORT, () => {
      console.log(`Server berjalan di http://localhost:${PORT}`);
      console.log(`Dokumentasi API: http://localhost:${PORT}/api-docs`);
    });
  } catch (err) {
    console.error('Gagal terhubung ke basis data:', err.message);
    process.exit(1);
  }
}

mulai();
