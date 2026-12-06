// tests/modul11.test.js
// Pengujian untuk empat pekerjaan yang dititipkan Modul 10 ke Modul 11, ditambah
// health check untuk hosting. Berjalan pada basis data uji (DB_NAME_TEST).
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import crypto from 'crypto';
import 'dotenv/config';

import app from '../app.js';
import pool from '../config/db.js';

const KUNCI_AKTIF = 'inv_kunci-aktif-' + Date.now();
const KUNCI_NONAKTIF = 'inv_kunci-nonaktif-' + Date.now();
const hash = (k) => crypto.createHash('sha256').update(k).digest('hex');

async function login() {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: 'staf@inventaris.test', password: 'password123' });
  return res.body.data;
}

beforeAll(async () => {
  await pool.execute(
    "INSERT INTO api_keys (nama_mitra, prefix, key_hash, aktif) VALUES ('UJI M11 Aktif', ?, ?, 1), ('UJI M11 Nonaktif', ?, ?, 0)",
    [KUNCI_AKTIF.slice(0, 12), hash(KUNCI_AKTIF), KUNCI_NONAKTIF.slice(0, 12), hash(KUNCI_NONAKTIF)]
  );
});

afterAll(async () => {
  await pool.execute("DELETE FROM api_keys WHERE nama_mitra LIKE 'UJI M11%'");
  await pool.end();
});

describe('Finalisasi API', () => {
  it('pengujian berjalan pada basis data uji, bukan basis data aplikasi', async () => {
    const [[{ db }]] = await pool.query('SELECT DATABASE() AS db');
    expect(db).toBe(process.env.DB_NAME_TEST);
    expect(db).not.toBe(process.env.DB_NAME);
  });

  it('API Key disimpan sebagai hash dan dicocokkan dari tabel', async () => {
    const res = await request(app).get('/api/publik/ringkasan').set('x-api-key', KUNCI_AKTIF);
    expect(res.status).toBe(200);

    const [rows] = await pool.execute('SELECT key_hash FROM api_keys WHERE nama_mitra = ?', ['UJI M11 Aktif']);
    expect(rows[0].key_hash).toBe(hash(KUNCI_AKTIF));
    expect(rows[0].key_hash).not.toContain(KUNCI_AKTIF);
  });

  it('API Key yang dinonaktifkan ditolak 401', async () => {
    const res = await request(app).get('/api/publik/ringkasan').set('x-api-key', KUNCI_NONAKTIF);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('API_KEY_INVALID');
  });

  it('refresh token yang sudah dirotasi tercatat di tabel token_dicabut', async () => {
    const { refresh_token } = await login();
    const res = await request(app).post('/api/auth/refresh').send({ refresh_token });
    expect(res.status).toBe(200);

    const { jti } = JSON.parse(Buffer.from(refresh_token.split('.')[1], 'base64url'));
    const [rows] = await pool.execute('SELECT alasan FROM token_dicabut WHERE jti = ?', [jti]);
    expect(rows[0].alasan).toBe('rotasi');
  });

  it('logout mencabut refresh token sehingga tidak dapat dipakai lagi', async () => {
    const { refresh_token } = await login();

    const keluar = await request(app).post('/api/auth/logout').send({ refresh_token });
    expect(keluar.status).toBe(200);

    const coba = await request(app).post('/api/auth/refresh').send({ refresh_token });
    expect(coba.status).toBe(401);
    expect(coba.body.code).toBe('REFRESH_TOKEN_REUSED');
  });

  it('GET /health melaporkan server dan basis data sehat', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ status: 'ok', db: true });
  });
});
