const rateLimitService = require('../services/rateLimitService');

function getStats(req, res) {
  const stats = rateLimitService.getStats();
  return res.status(200).json(stats);
}

module.exports = {
  getStats,
};
