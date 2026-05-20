const productService = require('../services/productService');

async function createProduct(req, res) {
  const product = productService.createProductRecord(req.body);
  return res.status(201).json(product);
}

async function listProducts(req, res) {
  const limit = req.query.limit !== undefined ? req.query.limit : productService.DEFAULT_LIMIT;
  const offset = req.query.offset !== undefined ? req.query.offset : 0;
  const result = productService.listProducts({ limit, offset });
  return res.status(200).json(result);
}

async function getProduct(req, res) {
  const product = productService.getProductByIdFull(req.params.id);
  return res.status(200).json(product);
}

async function addMedia(req, res) {
  const product = productService.appendProductMedia(req.params.id, req.body);
  return res.status(200).json(product);
}

module.exports = {
  createProduct,
  listProducts,
  getProduct,
  addMedia,
};
