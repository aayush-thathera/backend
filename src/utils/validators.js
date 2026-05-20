const { body, param, query } = require('express-validator');

const URL_MAX_LENGTH = 2048;
const MAX_URLS_PER_ARRAY = 20;
const URL_PATTERN = /^https?:\/\/.+/i;

function isValidUrl(value) {
  if (typeof value !== 'string') return false;
  if (value.length > URL_MAX_LENGTH) return false;
  return URL_PATTERN.test(value);
}

function validateUrlArray(fieldName, { optional = false } = {}) {
  const chain = body(fieldName);
  const base = optional ? chain.optional() : chain;

  return base
    .isArray({ max: MAX_URLS_PER_ARRAY })
    .withMessage(`${fieldName} must be an array with at most ${MAX_URLS_PER_ARRAY} items`)
    .custom((urls) => {
      if (!Array.isArray(urls)) return true;
      for (const url of urls) {
        if (!isValidUrl(url)) {
          throw new Error(
            `Each ${fieldName} entry must be a string starting with http:// or https:// (max ${URL_MAX_LENGTH} chars)`
          );
        }
      }
      return true;
    });
}

const postRequestRules = [
  body('user_id')
    .exists({ checkNull: true })
    .withMessage('user_id is required')
    .bail()
    .isString()
    .withMessage('user_id must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('user_id must be non-empty'),
  body('payload')
    .exists({ checkNull: true })
    .withMessage('payload is required'),
];

const createProductRules = [
  body('name')
    .exists({ checkNull: true })
    .withMessage('name is required')
    .bail()
    .isString()
    .withMessage('name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('name must be non-empty'),
  body('sku')
    .exists({ checkNull: true })
    .withMessage('sku is required')
    .bail()
    .isString()
    .withMessage('sku must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('sku must be non-empty'),
  validateUrlArray('image_urls', { optional: true }),
  validateUrlArray('video_urls', { optional: true }),
];

const appendMediaRules = [
  body().custom((value) => {
    const hasImages = Array.isArray(value.image_urls) && value.image_urls.length > 0;
    const hasVideos = Array.isArray(value.video_urls) && value.video_urls.length > 0;
    if (!hasImages && !hasVideos) {
      throw new Error('At least one of image_urls or video_urls is required with at least one URL');
    }
    return true;
  }),
  validateUrlArray('image_urls', { optional: true }),
  validateUrlArray('video_urls', { optional: true }),
];

const listProductsRules = [
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('limit must be an integer between 1 and 100')
    .toInt(),
  query('offset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('offset must be a non-negative integer')
    .toInt(),
];

const productIdParam = [
  param('id').isUUID().withMessage('id must be a valid UUID'),
];

module.exports = {
  URL_MAX_LENGTH,
  MAX_URLS_PER_ARRAY,
  isValidUrl,
  postRequestRules,
  createProductRules,
  appendMediaRules,
  listProductsRules,
  productIdParam,
};
