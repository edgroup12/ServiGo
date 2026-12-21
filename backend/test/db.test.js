const { afterEach, beforeEach, describe, it } = require('node:test');
const assert = require('node:assert/strict');
const mongoose = require('mongoose');
const { ConfigurationError, validateEnvironment } = require('../config');

const dbModulePath = require.resolve('../db');
const originalConnect = mongoose.connect;

let connectCalls;

beforeEach(() => {
    connectCalls = 0;
    delete require.cache[dbModulePath];
    mongoose.connect = async () => {
        connectCalls += 1;
        return mongoose;
    };
});

afterEach(() => {
    mongoose.connect = originalConnect;
    delete require.cache[dbModulePath];
});

describe('Environment configuration', () => {
    it('requires JWT_SECRET with a stable configuration error code', () => {
        assert.throws(
            () => validateEnvironment({ MONGODB_URI: 'mongodb://example' }),
            (error) => {
                assert.equal(error instanceof ConfigurationError, true);
                assert.equal(error.code, 'CONFIGURATION_INVALID');
                assert.match(error.message, /Missing required environment variables: JWT_SECRET/);
                return true;
            }
        );
    });

    it('rejects wildcard origins in production', () => {
        assert.throws(
            () => validateEnvironment({
                NODE_ENV: 'production',
                JWT_SECRET: 'test-secret',
                MONGODB_URI: 'mongodb://example',
                ALLOWED_ORIGINS: '*'
            }),
            /ALLOWED_ORIGINS cannot contain a wildcard in production/
        );
    });

    it('allows explicitly configured memory database in development', () => {
        assert.deepEqual(
            validateEnvironment({
                NODE_ENV: 'development',
                JWT_SECRET: 'test-secret',
                USE_MEMORY_DB: 'true'
            }),
            { isProduction: false, useMemoryDatabase: true }
        );
    });
});

describe('MongoDB connection helper', () => {
    it('fails fast when MONGODB_URI is missing', async () => {
        const connectDatabase = require('../db');

        await assert.rejects(
            connectDatabase(''),
            /MONGODB_URI is required/
        );
        assert.equal(connectCalls, 0);
    });

    it('shares one connection attempt across concurrent calls', async () => {
        const connectDatabase = require('../db');

        const [firstConnection, secondConnection] = await Promise.all([
            connectDatabase('mongodb://127.0.0.1:27017/servigo-test'),
            connectDatabase('mongodb://127.0.0.1:27017/servigo-test')
        ]);

        assert.equal(connectCalls, 1);
        assert.equal(firstConnection, mongoose.connection);
        assert.equal(secondConnection, mongoose.connection);
    });
});
