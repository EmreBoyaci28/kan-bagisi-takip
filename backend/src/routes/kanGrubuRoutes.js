const express = require('express');
const { getKanGruplari } = require('../controllers/kanGrubuController');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

router.get('/', verifyToken, getKanGruplari);

module.exports = router;