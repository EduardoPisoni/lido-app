const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// As migrações do banco são arquivos .sql (pasta drizzle/).
config.resolver.sourceExts.push('sql');

module.exports = config;
