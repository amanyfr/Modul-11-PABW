// docs/openapi.js
// Spesifikasi OpenAPI 3.0. Halaman /api-docs dibangkitkan dari berkas ini.
const skemaBarang = {
  type: 'object',
  properties: {
    id: { type: 'integer', example: 1 },
    kode_barang: { type: 'string', example: 'BRG-001' },
    nama_barang: { type: 'string', example: 'Laptop Lenovo ThinkPad E14' },
    kategori_id: { type: 'integer', example: 1 },
    satuan: { type: 'string', example: 'unit' },
    harga: { type: 'integer', example: 12500000 },
    stok: { type: 'integer', example: 12 }
  }
};

const badanBarang = {
  type: 'object',
  required: ['kode_barang', 'nama_barang', 'kategori_id', 'harga', 'stok'],
  properties: {
    kode_barang: { type: 'string', example: 'BRG-020' },
    nama_barang: { type: 'string', example: 'Headset Logitech H390' },
    kategori_id: { type: 'integer', example: 1 },
    satuan: { type: 'string', example: 'unit' },
    harga: { type: 'integer', example: 350000 },
    stok: { type: 'integer', example: 10 }
  }
};

const responsGalat = {
  type: 'object',
  properties: {
    success: { type: 'boolean', example: false },
    message: { type: 'string' },
    code: { type: 'string' }
  }
};

const idParam = { name: 'id', in: 'path', required: true, schema: { type: 'integer' } };
const amanJWT = [{ BearerAuth: [] }];

module.exports = {
  openapi: '3.0.3',
  info: {
    title: 'Secure Inventaris API',
    version: '1.1.0',
    description: 'Dokumentasi REST API proyek inventaris hasil Modul 11 PABW. Gunakan tombol Authorize untuk mengisi Bearer Token (JWT) dan API Key, lalu coba setiap endpoint lewat tombol Try it out.'
  },
  servers: [
    process.env.PUBLIC_URL
      ? { url: process.env.PUBLIC_URL, description: 'Server produksi' }
      : { url: 'http://localhost:3000', description: 'Server pengembangan lokal' }
  ],
  tags: [
    { name: 'Autentikasi', description: 'Login, refresh token, dan profil' },
    { name: 'Barang', description: 'CRUD barang, memerlukan JWT' },
    { name: 'Publik', description: 'Rute integrasi server-to-server, memerlukan API Key' }
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Access token dari POST /api/auth/login'
      },
      ApiKeyAuth: {
        type: 'apiKey',
        in: 'header',
        name: 'x-api-key',
        description: 'API Key untuk rute /api/publik'
      }
    },
    schemas: {
      Barang: skemaBarang,
      BadanBarang: badanBarang,
      Galat: responsGalat
    }
  },
  paths: {
    '/api/auth/login': {
      post: {
        tags: ['Autentikasi'],
        summary: 'Masuk dan memperoleh access token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@inventaris.test' },
                  password: { type: 'string', example: 'password123' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Login berhasil, access dan refresh token diterbitkan' },
          401: { description: 'Kredensial salah', content: { 'application/json': { schema: responsGalat } } },
          429: { description: 'Terlalu banyak percobaan masuk' }
        }
      }
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Autentikasi'],
        summary: 'Memperbarui access token memakai refresh token',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', properties: { refresh_token: { type: 'string' } } } } }
        },
        responses: { 200: { description: 'Token baru diterbitkan' }, 401: { description: 'Refresh token tidak valid' } }
      }
    },
    '/api/auth/logout': {
      post: {
        tags: ['Autentikasi'],
        summary: 'Keluar dan mencabut refresh token',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { type: 'object', properties: { refresh_token: { type: 'string' } } } } }
        },
        responses: { 200: { description: 'Refresh token dicabut' }, 401: { description: 'Refresh token tidak valid' } }
      }
    },
    '/api/auth/profil': {
      get: {
        tags: ['Autentikasi'],
        summary: 'Profil pengguna yang sedang masuk',
        security: amanJWT,
        responses: { 200: { description: 'Profil pengguna' }, 401: { description: 'Token tidak valid' } }
      }
    },
    '/api/barang': {
      get: {
        tags: ['Barang'],
        summary: 'Daftar barang dengan filter dan pagination',
        security: amanJWT,
        parameters: [
          { name: 'cari', in: 'query', schema: { type: 'string' } },
          { name: 'kategori_id', in: 'query', schema: { type: 'integer' } },
          { name: 'stok_min', in: 'query', schema: { type: 'integer' } },
          { name: 'halaman', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'batas', in: 'query', schema: { type: 'integer', default: 10, maximum: 50 } }
        ],
        responses: { 200: { description: 'Daftar barang beserta meta' } }
      },
      post: {
        tags: ['Barang'],
        summary: 'Menambah barang baru (khusus admin)',
        security: amanJWT,
        requestBody: { required: true, content: { 'application/json': { schema: badanBarang } } },
        responses: { 201: { description: 'Barang ditambahkan' }, 400: { description: 'Validasi gagal' }, 403: { description: 'Peran tidak berhak' } }
      }
    },
    '/api/barang/{id}': {
      get: {
        tags: ['Barang'], summary: 'Detail satu barang', security: amanJWT, parameters: [idParam],
        responses: { 200: { description: 'Detail barang' }, 404: { description: 'Tidak ditemukan' } }
      },
      patch: {
        tags: ['Barang'], summary: 'Mengubah sebagian data barang (khusus admin)', security: amanJWT, parameters: [idParam],
        requestBody: { content: { 'application/json': { schema: badanBarang } } },
        responses: { 200: { description: 'Barang diubah' } }
      },
      delete: {
        tags: ['Barang'], summary: 'Menghapus barang (khusus admin)', security: amanJWT, parameters: [idParam],
        responses: { 200: { description: 'Barang dihapus' } }
      }
    },
    '/health': {
      get: {
        tags: ['Publik'],
        summary: 'Pemeriksaan kesehatan server dan basis data',
        responses: { 200: { description: 'Server sehat' }, 503: { description: 'Basis data tidak dapat dihubungi' } }
      }
    },
    '/api/publik/ringkasan': {
      get: {
        tags: ['Publik'],
        summary: 'Ringkasan jumlah barang, stok, dan kategori',
        security: [{ ApiKeyAuth: [] }],
        responses: { 200: { description: 'Ringkasan inventaris' }, 401: { description: 'API Key tidak ada atau salah' } }
      }
    }
  }
};
