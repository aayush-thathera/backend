/**
 * Per-key async mutex: serializes concurrent work for the same key (e.g. user_id).
 * Prevents rate-limit check-and-record races when parallel requests share a user.
 */
const queues = new Map();

async function withUserLock(userId, fn) {
  const previous = queues.get(userId) || Promise.resolve();

  let release;
  const gate = new Promise((resolve) => {
    release = resolve;
  });

  const chained = previous.then(() => gate);
  queues.set(userId, chained);

  await previous;

  try {
    return await fn();
  } finally {
    release();
    if (queues.get(userId) === chained) {
      queues.delete(userId);
    }
  }
}

module.exports = { withUserLock };
