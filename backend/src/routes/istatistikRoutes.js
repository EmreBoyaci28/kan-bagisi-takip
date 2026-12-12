const express = require('express');
const { getIstatistikler } = require('../controllers/istatistikController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, getIstatistikler);

module.exports = router;