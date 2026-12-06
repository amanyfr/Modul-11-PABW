// utils/asyncHandler.js
// Membungkus handler async agar galat yang dilempar diteruskan ke errorHandler.
function asyncHandler(fn) {
  return function (req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
