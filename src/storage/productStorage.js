/**
 * Split storage: core product fields vs media arrays.
 * List queries only touch products + counts, not full URL lists.
 */
const products = new Map();
const productMedia = new Map();
const skuIndex = new Map();

function createProduct(core, media) {
  products.set(core.id, core);
  productMedia.set(core.id, media);
  skuIndex.set(core.sku, core.id);
}

function getProductById(id) {
  return products.get(id);
}

function getMediaByProductId(id) {
  return productMedia.get(id);
}

function skuExists(sku) {
  return skuIndex.has(sku);
}

function getAllProductIds() {
  return Array.from(products.keys());
}

function appendMedia(productId, { imageUrls = [], videoUrls = [] }) {
  const media = productMedia.get(productId);
  if (!media) return null;

  media.image_urls.push(...imageUrls);
  media.video_urls.push(...videoUrls);
  return media;
}

module.exports = {
  products,
  productMedia,
  createProduct,
  getProductById,
  getMediaByProductId,
  skuExists,
  getAllProductIds,
  appendMedia,
};
