const Redis = require('ioredis');
const env = require('./env');

let redis;

if (env.REDIS_HOST) {
    redis = new Redis({
        host: env.REDIS_HOST,
        port: env.REDIS_PORT,
        password: env.REDIS_PASSWORD || undefined,
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
            if (times > 3) {
                console.warn('Redis: max retries reached, running without cache');
                return null;
            }
            return Math.min(times * 200, 2000);
        },
    });

    redis.on('error', (err) => {
        console.warn('Redis connection error (caching disabled):', err.message);
    });

    redis.on('connect', () => {
        console.log('✅ Redis connected');
    });
} else {
    // In-memory fallback for development
    const cache = new Map();
    redis = {
        get: async (key) => cache.get(key) || null,
        set: async (key, value, ...args) => { cache.set(key, value); return 'OK'; },
        setex: async (key, ttl, value) => { cache.set(key, value); return 'OK'; },
        del: async (key) => { cache.delete(key); return 1; },
        exists: async (key) => cache.has(key) ? 1 : 0,
        keys: async (pattern) => [...cache.keys()],
        flushall: async () => { cache.clear(); return 'OK'; },
    };
    console.log('⚠️  Redis not configured, using in-memory cache');
}

module.exports = redis;
