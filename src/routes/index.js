const express = require('express');
const requestRoutes = require('./requestRoutes');
const statsRoutes = require('./statsRoutes');
const productRoutes = require('./productRoutes');

const router = express.Router();

router.use(requestRoutes);
router.use(statsRoutes);
router.use(productRoutes);

module.exports = router;
