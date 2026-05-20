const rateLimitService = require('../services/rateLimitService');
const { message, error } = require('../utils/response');

async function submitRequest(req, res) {
  const { user_id } = req.body;
  const result = await rateLimitService.processRequest(user_id);

  if (!result.accepted) {
    return error(res, 429, 'Rate limit exceeded. Maximum 5 requests per minute per user.');
  }

  return message(res, 201, 'Request accepted');
}

module.exports = {
  submitRequest,
};
