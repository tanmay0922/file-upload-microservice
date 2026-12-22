// src/config/redis.config.js
// BullMQ creates its own Redis (ioredis) connections from these options.
const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: Number(process.env.REDIS_PORT) || 6379,
};

module.exports = { connection };
