// controllers/authController.js
// Login, refresh token, logout, dan profil. Password diperiksa memakai bcrypt.
//
// Modul 11: daftar refresh token yang sudah dipakai dipindah dari memori proses
// (new Set()) ke tabel token_dicabut. Setiap refresh token kini membawa jti,
// yaitu pengenal unik, sehingga yang disimpan cukup jti-nya, bukan token utuh.
// Daftar itu tetap berlaku walaupun server dijalankan ulang atau berjalan
// lebih dari satu proses.
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const AppError = require('../utils/AppError');
const { sukses } = require('../utils/response');

// Membuat sepasang token. Access token berumur pendek, refresh token berumur
// panjang dan hanya boleh dipakai untuk meminta access token baru.
function buatToken(pengguna) {
  const payload = { sub: pengguna.id, email: pengguna.email, role: pengguna.role };

  const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
    expiresIn: process.env.JWT_ACCESS_EXPIRES || '15m'
  });

  const refreshToken = jwt.sign(
    { sub: pengguna.id, tipe: 'refresh', jti: crypto.randomUUID() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRES || '7d' }
  );

  return { accessToken, refreshToken };
}

// Memeriksa refresh token kiriman klien lalu mengembalikan payload-nya.
function periksaRefreshToken(refreshToken) {
  if (!refreshToken) {
    throw new AppError('Refresh token wajib dikirim', 400, 'REFRESH_TOKEN_MISSING');
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
  } catch (err) {
    throw new AppError('Refresh token tidak valid atau kedaluwarsa', 401, 'REFRESH_TOKEN_INVALID');
  }

  // Refresh token tidak boleh dipakai sebagai access token, dan sebaliknya.
  if (payload.tipe !== 'refresh' || !payload.jti) {
    throw new AppError('Token yang dikirim bukan refresh token', 401, 'REFRESH_TOKEN_INVALID');
  }
  return payload;
}

// Mencatat jti ke tabel token_dicabut. PRIMARY KEY pada jti membuat INSERT
// gagal bila jti sudah tercatat, sehingga pemakaian ulang langsung ketahuan
// tanpa celah waktu antara memeriksa dan mencatat.
async function cabutToken(payload, alasan) {
  try {
    await pool.execute(
      'INSERT INTO token_dicabut (jti, user_id, alasan, kedaluwarsa_pada) VALUES (?, ?, ?, FROM_UNIXTIME(?))',
      [payload.jti, payload.sub, alasan, payload.exp]
    );
    return true;
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return false;
    throw err;
  }
}

async function login(req, res) {
  const { email, password } = req.body || {};
  if (!email || !password) {
    throw new AppError('Email dan password wajib diisi', 400, 'VALIDATION_ERROR');
  }

  const [rows] = await pool.execute(
    'SELECT id, name, email, password, role FROM users WHERE email = ?',
    [email]
  );

  const pengguna = rows[0];
  const cocok = pengguna ? await bcrypt.compare(password, pengguna.password) : false;
  if (!cocok) {
    throw new AppError('Email atau password salah', 401, 'INVALID_CREDENTIALS');
  }

  const { accessToken, refreshToken } = buatToken(pengguna);

  return sukses(res, {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: process.env.JWT_ACCESS_EXPIRES || '15m',
    pengguna: { id: pengguna.id, nama: pengguna.name, email: pengguna.email, role: pengguna.role }
  }, 'Login berhasil');
}

async function refresh(req, res) {
  const payload = periksaRefreshToken((req.body || {}).refresh_token);

  // Rotasi: setiap refresh token hanya boleh dipakai sekali.
  if (!(await cabutToken(payload, 'rotasi'))) {
    throw new AppError('Refresh token sudah pernah dipakai, silakan login ulang', 401, 'REFRESH_TOKEN_REUSED');
  }

  const [rows] = await pool.execute('SELECT id, name, email, role FROM users WHERE id = ?', [payload.sub]);
  if (rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan', 401, 'PENGGUNA_TIDAK_ADA');
  }

  const { accessToken, refreshToken } = buatToken(rows[0]);
  return sukses(res, {
    access_token: accessToken,
    refresh_token: refreshToken,
    token_type: 'Bearer',
    expires_in: process.env.JWT_ACCESS_EXPIRES || '15m'
  }, 'Token berhasil diperbarui');
}

async function logout(req, res) {
  const payload = periksaRefreshToken((req.body || {}).refresh_token);
  await cabutToken(payload, 'logout');

  // Baris yang masa berlakunya sudah habis tidak diperlukan lagi.
  await pool.execute('DELETE FROM token_dicabut WHERE kedaluwarsa_pada < NOW()');

  return sukses(res, null, 'Logout berhasil, refresh token sudah dicabut');
}

async function profil(req, res) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, role FROM users WHERE id = ?',
    [req.pengguna.sub]
  );
  if (rows.length === 0) {
    throw new AppError('Pengguna tidak ditemukan', 404, 'PENGGUNA_TIDAK_ADA');
  }
  return sukses(res, rows[0], 'Profil berhasil diambil');
}

module.exports = { login, refresh, logout, profil };
