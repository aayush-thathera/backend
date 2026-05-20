const {
  MAX_REQUESTS,
  getOrCreateUser,
  pruneOldTimestamps,
  getStatsSnapshot,
} = require('../storage/rateLimitStorage');
const { withUserLock } = require('../utils/userLock');

async function processRequest(userId) {
  return withUserLock(userId, async () => {
    const now = Date.now();
    const record = getOrCreateUser(userId);
    pruneOldTimestamps(record, now);

    if (record.timestamps.length >= MAX_REQUESTS) {
      record.rejectedTotal += 1;
      return { accepted: false };
    }

    record.timestamps.push(now);
    return { accepted: true };
  });
}

function getStats() {
  return { users: getStatsSnapshot() };
}

module.exports = {
  processRequest,
  getStats,
};
