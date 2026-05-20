const { v4: uuidv4 } = require('uuid');
const { AppError } = require('../middlewares/errorHandler');
const {
  createProduct,
  getProductById,
  getMediaByProductId,
  skuExists,
  getAllProductIds,
  appendMedia,
} = require('../storage/productStorage');

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

function normalizeUrlArrays(image_urls, video_urls) {
  return {
    image_urls: Array.isArray(image_urls) ? [...image_urls] : [],
    video_urls: Array.isArray(video_urls) ? [...video_urls] : [],
  };
}

function buildFullProduct(core, media) {
  return {
    id: core.id,
    name: core.name,
    sku: core.sku,
    image_urls: media.image_urls,
    video_urls: media.video_urls,
    created_at: core.created_at,
  };
}

function buildListItem(core, media) {
  const imageCount = media.image_urls.length;
  const videoCount = media.video_urls.length;
  return {
    id: core.id,
    name: core.name,
    sku: core.sku,
    image_count: imageCount,
    video_count: videoCount,
    thumbnail_url: imageCount > 0 ? media.image_urls[0] : null,
  };
}

function createProductRecord({ name, sku, image_urls, video_urls }) {
  if (skuExists(sku)) {
    throw new AppError('SKU already exists', 409);
  }

  const id = uuidv4();
  const created_at = new Date().toISOString();
  const core = { id, name, sku, created_at };
  const media = normalizeUrlArrays(image_urls, video_urls);

  createProduct(core, media);
  return buildFullProduct(core, media);
}

function listProducts({ limit = DEFAULT_LIMIT, offset = 0 }) {
  const safeLimit = Math.min(Math.max(1, limit), MAX_LIMIT);
  const safeOffset = Math.max(0, offset);

  const allIds = getAllProductIds();
  const total = allIds.length;
  const pageIds = allIds.slice(safeOffset, safeOffset + safeLimit);

  const items = pageIds.map((id) => {
    const core = getProductById(id);
    const media = getMediaByProductId(id);
    return buildListItem(core, media);
  });

  return {
    items,
    pagination: {
      limit: safeLimit,
      offset: safeOffset,
      total,
    },
  };
}

function getProductByIdFull(id) {
  const core = getProductById(id);
  if (!core) {
    throw new AppError('Product not found', 404);
  }
  const media = getMediaByProductId(id);
  return buildFullProduct(core, media);
}

function appendProductMedia(id, { image_urls, video_urls }) {
  const core = getProductById(id);
  if (!core) {
    throw new AppError('Product not found', 404);
  }

  const imageUrls = Array.isArray(image_urls) ? image_urls : [];
  const videoUrls = Array.isArray(video_urls) ? video_urls : [];

  appendMedia(id, { imageUrls, videoUrls });
  const media = getMediaByProductId(id);
  return buildFullProduct(core, media);
}

module.exports = {
  DEFAULT_LIMIT,
  MAX_LIMIT,
  createProductRecord,
  listProducts,
  getProductByIdFull,
  appendProductMedia,
};
