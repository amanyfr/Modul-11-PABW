// middlewares/logger.js
// Mencatat metode, alamat, status, dan durasi setiap permintaan.
// Pada mode test catatan dimatikan agar laporan pengujian tetap bersih.
function logger(req, res, next) {
  if (process.env.NODE_ENV === 'test') return next();
  const mulai = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - mulai}ms`);
  });
  next();
}

module.exports = logger;
