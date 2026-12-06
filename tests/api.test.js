// tests/api.test.js
// Pengujian otomatis ditulis manual. Empat kategori: positive, negative,
// auth & RBAC, dan OWASP. Data uji memakai awalan UJI- dan dibersihkan di afterAll.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import 'dotenv/config';

import crypto from 'crypto';
import app from '../app.js';
import pool from '../config/db.js';

// Modul 11: API Key tidak lagi dibaca dari .env, tetapi dari tabel api_keys.
// Pengujian membuat satu kunci uji lalu menghapusnya di afterAll.
const KUNCI_UJI = 'inv_kunci-uji-otomatis-' + Date.now();

let tokenAdmin;
let tokenStaf;
let refreshAdmin;
let idUji;

beforeAll(async () => {
  const hash = crypto.createHash('sha256').update(KUNCI_UJI).digest('hex');
  await pool.execute(
    "INSERT INTO api_keys (nama_mitra, prefix, key_hash) VALUES ('UJI Otomatis', ?, ?)",
    [KUNCI_UJI.slice(0, 12), hash]
  );

  const admin = await request(app)
    .post('/api/auth/login')
    .send({ email: 'admin@inventaris.test', password: 'password123' });
  tokenAdmin = admin.body.data.access_token;
  refreshAdmin = admin.body.data.refresh_token;

  const staf = await request(app)
    .post('/api/auth/login')
    .send({ email: 'staf@inventaris.test', password: 'password123' });
  tokenStaf = staf.body.data.access_token;
});

afterAll(async () => {
  await pool.execute("DELETE FROM barang WHERE kode_barang LIKE 'UJI-%'");
  await pool.execute("DELETE FROM api_keys WHERE nama_mitra = 'UJI Otomatis'");
  await pool.end();
});

describe('Positive Test', () => {
  it('POST /api/auth/login mengembalikan access token', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@inventaris.test', password: 'password123' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('access_token');
    expect(res.body.data.token_type).toBe('Bearer');
  });

  it('GET /api/barang mengembalikan daftar dan metadata pagination', async () => {
    const res = await request(app)
      .get('/api/barang?batas=5')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
    expect(res.body.meta).toHaveProperty('total');
  });

  it('GET /api/barang/:id mengembalikan satu barang', async () => {
    const res = await request(app)
      .get('/api/barang/1')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(1);
    expect(res.body.data).toHaveProperty('kode_barang');
  });

  it('POST /api/barang menambah barang sebagai admin', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({
        kode_barang: 'UJI-001',
        nama_barang: 'Barang Uji Otomatis',
        kategori_id: 1,
        satuan: 'buah',
        harga: 50000,
        stok: 5
      });

    expect(res.status).toBe(201);
    expect(res.body.data.kode_barang).toBe('UJI-001');
    idUji = res.body.data.id;
  });

  it('PATCH /api/barang/:id mengubah stok', async () => {
    const res = await request(app)
      .patch(`/api/barang/${idUji}`)
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ stok: 42 });

    expect(res.status).toBe(200);
    expect(res.body.data.stok).toBe(42);
  });

  it('DELETE /api/barang/:id menghapus barang', async () => {
    const res = await request(app)
      .delete(`/api/barang/${idUji}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(200);
    const cek = await request(app)
      .get(`/api/barang/${idUji}`)
      .set('Authorization', `Bearer ${tokenAdmin}`);
    expect(cek.status).toBe(404);
  });

  it('GET /api/publik/ringkasan berhasil dengan API Key sah', async () => {
    const res = await request(app)
      .get('/api/publik/ringkasan')
      .set('x-api-key', KUNCI_UJI);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveProperty('jumlah_barang');
  });
});

describe('Negative Test', () => {
  it('POST /api/barang dengan body kosong ditolak 400', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({});

    expect(res.status).toBe(400);
    expect(res.body.code).toBe('VALIDATION_ERROR');
  });

  it('POST /api/barang dengan harga negatif ditolak 400', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ kode_barang: 'UJI-002', nama_barang: 'Harga Negatif', kategori_id: 1, harga: -1, stok: 1 });

    expect(res.status).toBe(400);
    expect(res.body.errors.some((e) => e.field === 'harga')).toBe(true);
  });

  it('POST /api/barang dengan kode duplikat ditolak 409', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ kode_barang: 'BRG-001', nama_barang: 'Duplikat', kategori_id: 1, harga: 1, stok: 1 });

    expect(res.status).toBe(409);
  });

  it('GET /api/barang/:id yang tidak ada menghasilkan 404', async () => {
    const res = await request(app)
      .get('/api/barang/999999')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    expect(res.status).toBe(404);
  });

  it('GET rute tidak terdaftar menghasilkan 404', async () => {
    const res = await request(app).get('/api/tidak-ada');
    expect(res.status).toBe(404);
    expect(res.body.code).toBe('NOT_FOUND');
  });
});

describe('Auth & RBAC Test', () => {
  it('GET /api/barang tanpa token ditolak 401', async () => {
    const res = await request(app).get('/api/barang');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_MISSING');
  });

  it('GET /api/barang dengan token rusak ditolak 401', async () => {
    const res = await request(app)
      .get('/api/barang')
      .set('Authorization', 'Bearer token.rusak.sekali');
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('TOKEN_INVALID');
  });

  it('staf boleh membaca daftar barang', async () => {
    const res = await request(app)
      .get('/api/barang')
      .set('Authorization', `Bearer ${tokenStaf}`);
    expect(res.status).toBe(200);
  });

  it('staf tidak boleh menambah barang, ditolak 403', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenStaf}`)
      .send({ kode_barang: 'UJI-003', nama_barang: 'Coba Staf', kategori_id: 1, harga: 1, stok: 1 });
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN_ROLE');
  });

  it('refresh token tidak dapat dipakai sebagai access token', async () => {
    const res = await request(app)
      .get('/api/barang')
      .set('Authorization', `Bearer ${refreshAdmin}`);
    expect(res.status).toBe(401);
  });
});

describe('OWASP Security Test', () => {
  it('API1: data tidak dapat diakses tanpa identitas sah', async () => {
    const res = await request(app).get('/api/barang/1');
    expect(res.status).toBe(401);
  });

  it('API3: kolom di luar skema dibuang, tidak ikut tersimpan', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ kode_barang: 'UJI-004', nama_barang: 'Barang Selundupan', kategori_id: 1, harga: 1000, stok: 1, id: 999999 });

    expect(res.status).toBe(201);
    expect(res.body.data.id).not.toBe(999999);
  });

  it('API4: body melebihi 10 KB ditolak 413', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ kode_barang: 'UJI-005', nama_barang: 'x'.repeat(20000), kategori_id: 1, harga: 1, stok: 1 });
    expect(res.status).toBe(413);
  });

  it('API8: header pengaman Helmet terpasang', async () => {
    const res = await request(app).get('/');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('API8: pesan galat internal tidak membocorkan struktur basis data', async () => {
    const res = await request(app)
      .post('/api/barang')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ kode_barang: 'UJI-006', nama_barang: 'Kategori Fiktif', kategori_id: 99999, harga: 1, stok: 1 });
    expect(JSON.stringify(res.body)).not.toMatch(/ER_|sql|FOREIGN KEY|barang_kategori_fk/i);
  });
});
