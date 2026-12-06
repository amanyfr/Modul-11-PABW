// app.js
// Seluruh middleware dan rute didaftarkan di sini. Berkas ini tidak menyalakan
// server, sehingga dapat diuji memakai Supertest tanpa membuka port.
require('dotenv').config({ quiet: true });

const path = require('path');
const fs = require('fs');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');

const logger = require('./middlewares/logger');
const errorHandler = require('./middlewares/errorHandler');
const { batasUmum } = require('./middlewares/rateLimit');
const AppError = require('./utils/AppError');
const { sukses } = require('./utils/response');

const app = express();

// Di hosting, aplikasi berada di belakang reverse proxy (nginx). Tanpa
// pengaturan ini semua permintaan tampak berasal dari IP proxy, sehingga
// pembatas permintaan menghitung seluruh pengguna sebagai satu IP.
app.set('trust proxy', Number(process.env.TRUST_PROXY) || 0);

// ------------------------------------------------------------ keamanan dasar
// OWASP API8 — Security Misconfiguration.
// Helmet memasang sekumpulan header pengaman, CORS dibatasi pada asal tertentu.
app.use(helmet());
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173').split(','),
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-api-key'],
    credentials: false
  })
);

// ------------------------------------------------------------ parser & batas
// Batas ukuran body JSON termasuk OWASP API4: tanpa batas, satu permintaan
// besar dapat menghabiskan memori server.
app.use(express.json({ limit: '10kb' }));

// Penanganan galat parser JSON. Tanpa ini, body yang melebihi batas atau bukan
// JSON yang sah jatuh ke penangan galat umum dan dilaporkan sebagai 500,
// padahal penyebabnya ada pada permintaan klien.
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({
      success: false,
      message: 'Ukuran body melebihi batas 10 KB',
      code: 'PAYLOAD_TOO_LARGE'
    });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Body bukan JSON yang sah',
      code: 'INVALID_JSON'
    });
  }
  next(err);
});

app.use(logger);

// Health check dipasang sebelum pembatas permintaan agar pemantau hosting yang
// memanggilnya berkala tidak menghabiskan kuota permintaan. Alamat /api/health
// disediakan untuk hosting yang hanya meneruskan awalan /api ke backend.
app.get(['/health', '/api/health'], async (req, res) => {
  let db = false;
  try {
    await require('./config/db').query('SELECT 1');
    db = true;
  } catch (err) {
    db = false;
  }
  res.status(db ? 200 : 503).json({
    success: db,
    message: db ? 'Server dan basis data berjalan' : 'Basis data tidak dapat dihubungi',
    data: { status: db ? 'ok' : 'error', db, uptime_detik: Math.round(process.uptime()) }
  });
});

app.use(batasUmum);

// ------------------------------------------------------------------- rute
const infoApi = (req, res) => sukses(res, { nama: 'Secure Inventaris API', versi: '1.1.0' }, 'API berjalan');
app.get('/api', infoApi);

// Deploy satu alamat: bila hasil build React (frontend/dist) tersedia, Express
// ikut melayani frontend sehingga React dan API berada pada origin yang sama.
// Tanpa folder dist (saat pengembangan), alamat / tetap menampilkan info API.
const folderFrontend = path.join(__dirname, 'frontend', 'dist');
const adaFrontend = fs.existsSync(path.join(folderFrontend, 'index.html'));
if (!adaFrontend) app.get('/', infoApi);

app.use('/api/auth', require('./routes/auth'));
app.use('/api/barang', require('./routes/barang'));
app.use('/api/publik', require('./routes/publik'));

const swaggerUi = require('swagger-ui-express');
const spesifikasi = require('./docs/openapi');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(spesifikasi, {
  customSiteTitle: 'Secure Inventaris API',
  swaggerOptions: { persistAuthorization: true }
}));

if (adaFrontend) {
  app.use(express.static(folderFrontend));
  // Rute selain /api, /health, dan /api-docs dikembalikan ke index.html agar
  // halaman React tetap terbuka saat dimuat ulang.
  app.get(/^\/(?!api(\/|$)|api-docs|health).*/, (req, res) => {
    res.sendFile(path.join(folderFrontend, 'index.html'));
  });
}

// ---------------------------------------------------------- penutup rantai
app.use((req, res, next) => {
  next(new AppError(`Rute ${req.method} ${req.originalUrl} tidak ditemukan`, 404, 'NOT_FOUND'));
});
app.use(errorHandler);

module.exports = app;
