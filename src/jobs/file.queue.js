// src/jobs/file.queue.js
const { Queue } = require('bullmq');
const { connection } = require('../config/redis.config');

const fileQueue = new Queue('file-processing', { connection });

/** Queue a freshly uploaded file for background processing. */
async function enqueueFileProcessingJob(fileId) {
  return fileQueue.add('process-file', { fileId }, { attempts: 3, backoff: { type: 'exponential', delay: 1000 } });
}

module.exports = { fileQueue, enqueueFileProcessingJob };
