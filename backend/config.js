const REQUIRED_ENVIRONMENT_VARIABLES = Object.freeze(['JWT_SECRET']);

class ConfigurationError extends Error {
    constructor(message) {
        super(message);
        this.name = 'ConfigurationError';
        this.code = 'CONFIGURATION_INVALID';
    }
}

const validateEnvironment = (env = process.env, { requireDatabase = true } = {}) => {
    const isProduction = env.NODE_ENV === 'production';
    const useMemoryDatabase = env.USE_MEMORY_DB === 'true';
    const required = [...REQUIRED_ENVIRONMENT_VARIABLES];

    if (requireDatabase && !useMemoryDatabase) required.push('MONGODB_URI');
    if (isProduction) required.push('ALLOWED_ORIGINS');

    const missing = [...new Set(required)].filter((name) => !String(env[name] || '').trim());
    if (missing.length > 0) {
        throw new ConfigurationError(`Missing required environment variables: ${missing.join(', ')}`);
    }

    if (isProduction && useMemoryDatabase) {
        throw new ConfigurationError('USE_MEMORY_DB cannot be enabled in production');
    }

    const origins = String(env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
    if (isProduction && origins.includes('*')) {
        throw new ConfigurationError('ALLOWED_ORIGINS cannot contain a wildcard in production');
    }

    return Object.freeze({ isProduction, useMemoryDatabase });
};

module.exports = { ConfigurationError, REQUIRED_ENVIRONMENT_VARIABLES, validateEnvironment };
