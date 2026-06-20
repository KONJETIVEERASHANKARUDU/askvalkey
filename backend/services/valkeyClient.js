import 'dotenv/config';
import Redis from 'ioredis';

const config = {
  host: process.env.VALKEY_HOST || 'localhost',
  port: parseInt(process.env.VALKEY_PORT) || 6379,
  retryStrategy(times) {
    if (times > 15) return null;
    return Math.min(times * 200, 3000);
  },
};

let client = null;
let pubClient = null;
let subClient = null;

export function getValkeyClient() {
  if (!client) {
    client = new Redis(config);
    client.on('error', (err) => console.error('[Valkey] Error:', err.message));
    client.on('connect', () => console.log('[Valkey] Connected'));
  }
  return client;
}

export function getPubClient() {
  if (!pubClient) {
    pubClient = new Redis(config);
    pubClient.on('error', (err) => console.error('[Valkey Pub] Error:', err.message));
  }
  return pubClient;
}

export function getSubClient() {
  if (!subClient) {
    subClient = new Redis(config);
    subClient.on('error', (err) => console.error('[Valkey Sub] Error:', err.message));
  }
  return subClient;
}
