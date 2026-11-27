const express = require('express');
const path = require('path');
const config = require('../config');

const router = express.Router();

// Serve uploaded files statically (images, documents, logos)
router.use('/', express.static(path.resolve(__dirname, '../../', config.uploadDir)));

module.exports = router;
