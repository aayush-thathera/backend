/**
 * In-memory rate limit state per user.
 * timestamps: accepted request times (ms) within rolling window
 * rejectedTotal: lifetime rejected count for stats
 */
const users = new Map();

const WINDOW_MS = 60 * 1000;
const MAX_REQUESTS = 5;

function getOrCreateUser(userId) {
  if (!users.has(userId)) {
    users.set(userId, { timestamps: [], rejectedTotal: 0 });
  }
  return users.get(userId);
}

function pruneOldTimestamps(record, now) {
  const cutoff = now - WINDOW_MS;
  record.timestamps = record.timestamps.filter((t) => t > cutoff);
}

function getStatsSnapshot() {
  const now = Date.now();
  const snapshot = {};

  for (const [userId, record] of users.entries()) {
    pruneOldTimestamps(record, now);
    snapshot[userId] = {
      accepted_requests_current_window: record.timestamps.length,
      rejected_requests_total: record.rejectedTotal,
    };
  }

  return snapshot;
}

module.exports = {
  WINDOW_MS,
  MAX_REQUESTS,
  getOrCreateUser,
  pruneOldTimestamps,
  getStatsSnapshot,
};
