// controllers/barangController.js
// Seluruh akses data tabel barang. Setiap nilai dari pengguna dikirim sebagai
// parameter prepared statement, tidak pernah digabung ke teks SQL.
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { sukses } = require('../utils/response');

// -------------------------------------------------------------------- READ
async function daftar(req, res) {
  const halaman = Math.max(Number(req.query.halaman) || 1, 1);
  const batas = Math.min(Math.max(Number(req.query.batas) || 10, 1), 50);
  const offset = (halaman - 1) * batas;

  let sql = `SELECT b.id, b.kode_barang, b.nama_barang, b.kategori_id,
                    k.nama AS kategori, b.satuan, b.harga, b.stok
             FROM barang b
             LEFT JOIN kategori k ON k.id = b.kategori_id
             WHERE 1=1`;
  let sqlHitung = 'SELECT COUNT(*) AS total FROM barang b WHERE 1=1';
  const nilai = [];

  if (req.query.kategori_id) {
    sql += ' AND b.kategori_id = ?';
    sqlHitung += ' AND b.kategori_id = ?';
    nilai.push(Number(req.query.kategori_id));
  }

  if (req.query.cari) {
    // Karakter %, _, dan \ adalah pengendali pola pada LIKE. Bila dikirim apa
    // adanya, pengguna dapat memakai % untuk membuka seluruh data meskipun
    // parameter pencarian diisi. Karena itu karakter tersebut di-escape lebih
    // dahulu, lalu pola dibungkus tanda persen milik aplikasi sendiri.
    const kataKunci = String(req.query.cari)
      .replace(/\\/g, '\\\\')
      .replace(/%/g, '\\%')
      .replace(/_/g, '\\_');

    sql += " AND b.nama_barang LIKE ? ESCAPE '\\\\'";
    sqlHitung += " AND b.nama_barang LIKE ? ESCAPE '\\\\'";
    nilai.push(`%${kataKunci}%`);
  }

  if (req.query.stok_min) {
    sql += ' AND b.stok >= ?';
    sqlHitung += ' AND b.stok >= ?';
    nilai.push(Number(req.query.stok_min));
  }

  sql += ' ORDER BY b.id LIMIT ? OFFSET ?';

  const [rows] = await pool.query(sql, [...nilai, batas, offset]);
  const [[{ total }]] = await pool.query(sqlHitung, nilai);

  return sukses(res, rows, 'Daftar barang berhasil diambil', 200, {
    halaman,
    batas,
    total,
    total_halaman: Math.ceil(total / batas)
  });
}

async function cariById(id) {
  const [rows] = await pool.execute(
    `SELECT id, kode_barang, nama_barang, kategori_id, satuan, harga, stok
     FROM barang WHERE id = ?`,
    [id]
  );
  return rows[0];
}

async function detail(req, res) {
  const barang = await cariById(req.params.id);
  if (!barang) {
    throw new AppError('Barang tidak ditemukan', 404, 'BARANG_TIDAK_DITEMUKAN');
  }
  return sukses(res, barang, 'Detail barang berhasil diambil');
}

// ------------------------------------------------------------------ CREATE
async function tambah(req, res) {
  const { kode_barang, nama_barang, kategori_id, satuan, harga, stok } = req.body;

  const [hasil] = await pool.execute(
    `INSERT INTO barang (kode_barang, nama_barang, kategori_id, satuan, harga, stok, created_at)
     VALUES (?, ?, ?, ?, ?, ?, NOW())`,
    [kode_barang, nama_barang, kategori_id, satuan, harga, stok]
  );

  return sukses(res, await cariById(hasil.insertId), 'Barang berhasil ditambahkan', 201);
}

// ------------------------------------------------------------------ UPDATE
async function ubah(req, res) {
  const kolom = Object.keys(req.body);
  if (kolom.length === 0) {
    throw new AppError('Tidak ada kolom yang diubah', 400, 'VALIDATION_ERROR');
  }

  // Nama kolom berasal dari skema Zod (whitelist), bukan dari klien.
  const set = kolom.map((k) => `${k} = ?`).join(', ');
  const [hasil] = await pool.execute(
    `UPDATE barang SET ${set}, updated_at = NOW() WHERE id = ?`,
    [...kolom.map((k) => req.body[k]), req.params.id]
  );

  if (hasil.affectedRows === 0) {
    throw new AppError('Barang tidak ditemukan', 404, 'BARANG_TIDAK_DITEMUKAN');
  }

  return sukses(res, await cariById(req.params.id), 'Barang berhasil diubah');
}

// ------------------------------------------------------------------ DELETE
async function hapus(req, res) {
  const [hasil] = await pool.execute('DELETE FROM barang WHERE id = ?', [req.params.id]);
  if (hasil.affectedRows === 0) {
    throw new AppError('Barang tidak ditemukan', 404, 'BARANG_TIDAK_DITEMUKAN');
  }
  return sukses(res, null, 'Barang berhasil dihapus');
}

module.exports = { daftar, detail, tambah, ubah, hapus };
