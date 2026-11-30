module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    // Permite importar os arquivos .sql das migrações do banco (pasta drizzle/).
    plugins: [['inline-import', { extensions: ['.sql'] }]],
  };
};
