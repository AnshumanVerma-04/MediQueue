import mongoose from 'mongoose';

/**
 * Runs work inside a MongoDB transaction when connected to a replica set/mongos,
 * and falls back cleanly on standalone MongoDB while preserving atomic DB ops.
 */
export async function runInTransaction(work) {
  let session = null;
  try {
    session = await mongoose.startSession();
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const msg = error?.message || '';
    if (
      msg.includes('Transaction numbers are only allowed on a replica set') ||
      msg.includes('does not support transactions')
    ) {
      return work(null);
    }
    throw error;
  } finally {
    if (session) {
      await session.endSession();
    }
  }
}
