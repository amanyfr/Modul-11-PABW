// routes/auth.js
// Rute autentikasi. Login memakai pembatas yang lebih ketat.
// Modul 11 menambah POST /logout untuk mencabut refresh token.
const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const authJWT = require('../middlewares/authJWT');
const { batasLogin } = require('../middlewares/rateLimit');
const c = require('../controllers/authController');

const router = express.Router();

router.post('/login', batasLogin, asyncHandler(c.login));
router.post('/refresh', asyncHandler(c.refresh));
router.post('/logout', asyncHandler(c.logout));
router.get('/profil', authJWT, asyncHandler(c.profil));

module.exports = router;
