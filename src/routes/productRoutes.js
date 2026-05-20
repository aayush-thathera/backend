const express = require('express');
const productController = require('../controllers/productController');
const asyncHandler = require('../utils/asyncHandler');
const validate = require('../middlewares/validate');
const {
  createProductRules,
  appendMediaRules,
  listProductsRules,
  productIdParam,
} = require('../utils/validators');

const router = express.Router();

router.post(
  '/products',
  createProductRules,
  validate,
  asyncHandler(productController.createProduct)
);

router.get(
  '/products',
  listProductsRules,
  validate,
  asyncHandler(productController.listProducts)
);

router.get(
  '/products/:id',
  productIdParam,
  validate,
  asyncHandler(productController.getProduct)
);

router.post(
  '/products/:id/media',
  productIdParam,
  appendMediaRules,
  validate,
  asyncHandler(productController.addMedia)
);

module.exports = router;
