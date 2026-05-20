const express = require('express');
const requestController = require('../controllers/requestController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middlewares/validate');
const { postRequestRules } = require('../utils/validators');

const router = express.Router();

router.post(
  '/request',
  postRequestRules,
  validate,
  asyncHandler(requestController.submitRequest)
);

module.exports = router;
