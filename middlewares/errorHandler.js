// middlewares/errorHandler.js
// Penangan galat terpusat. Pesan internal disamarkan (OWASP API8), dan stack
// trace hanya dikirim ketika NODE_ENV bernilai development.
const { gagal } = require('../utils/response');

function errorHandler(err, req, res, next) {
  if (err.name === 'AppError') {
    return gagal(res, err.message, err.statusCode, err.code);
  }

  if (err.code === 'ER_DUP_ENTRY') {
    return gagal(res, 'Data dengan nilai unik yang sama sudah ada', 409, 'DUPLICATE_ENTRY');
  }

  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return gagal(res, 'Kategori yang dirujuk tidak ditemukan', 400, 'KATEGORI_TIDAK_ADA');
  }

  console.error('[galat]', err.message);
  const body = {
    success: false,
    message: 'Terjadi kesalahan pada server',
    code: 'INTERNAL_ERROR',
  };
  if (process.env.NODE_ENV === 'development') body.stack = err.stack;
  return res.status(500).json(body);
}

module.exports = errorHandler;
