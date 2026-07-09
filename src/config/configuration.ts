export default () => ({
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT || '3001', 10),
  apiPrefix: process.env.API_PREFIX || 'api/v1',
  corsOrigin: (process.env.CORS_ORIGIN || 'http://localhost:3000').split(','),

  auth: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'dev_access_secret',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
    bcryptSaltRounds: parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10),
  },

  database: {
    type: process.env.DB_TYPE || 'sqlite',
    sqlitePath: process.env.DB_SQLITE_PATH || 'data/copd.sqlite',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_DATABASE || 'copd_prediction',
    ssl: process.env.DB_SSL === 'true',
  },

  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || 'sarah.mitchell@copdcare.example',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!',
  },

  uploads: {
    dir: process.env.UPLOADS_DIR || 'uploads',
    maxAudioFileSizeMb: parseInt(process.env.MAX_AUDIO_FILE_SIZE_MB || '25', 10),
  },

  audioModel: {
    serviceUrl: process.env.AUDIO_MODEL_SERVICE_URL || '',
    timeoutMs: parseInt(process.env.AUDIO_MODEL_SERVICE_TIMEOUT_MS || '15000', 10),
    version: process.env.AUDIO_MODEL_VERSION || 'untrained',
  },

  clinicalModel: {
    version: process.env.CLINICAL_MODEL_VERSION || 'GradientBoost Ensemble v2.4.1',
  },
});
