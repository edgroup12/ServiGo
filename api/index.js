const app = require('../backend/app');
const connectDatabase = require('../backend/db');
const { validateEnvironment } = require('../backend/config');

const createHandler = ({
    application = app,
    connect = connectDatabase,
    validate = validateEnvironment,
    logger = console
} = {}) => (
    async (req, res) => {
        try {
            validate(process.env, { requireDatabase: false });
            await connect();
            return application(req, res);
        } catch (error) {
            const isConfigurationError = error.code === 'CONFIGURATION_INVALID';
            const code = isConfigurationError ? 'CONFIGURATION_INVALID' : 'DATABASE_UNAVAILABLE';
            const message = isConfigurationError
                ? 'Server configuration is invalid'
                : 'Database service is temporarily unavailable';
            logger.error(`${code}:`, error.message);
            return res.status(503).json({ success: false, code, message });
        }
    }
);

module.exports = createHandler();
module.exports.createHandler = createHandler;