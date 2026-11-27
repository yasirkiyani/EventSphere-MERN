const mongoose = require('mongoose');

// MongoDB transactions require a replica set or mongos. Atlas (M0+) supports
// them; a standalone local mongod does not. Detect support and fall back to
// running the callback directly so local dev and tests keep working.
const supportsTransactions = () => {
  const type = mongoose.connection.client?.topology?.description?.type || '';
  return type.includes('ReplicaSet') || type === 'Sharded' || type === 'LoadBalanced';
};

// Runs `fn` inside a transaction when the connected cluster supports it,
// otherwise runs it directly. Returns fn's return value.
const runInTransaction = async (fn) => {
  if (!supportsTransactions()) return fn();
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
};

module.exports = { runInTransaction, supportsTransactions };
