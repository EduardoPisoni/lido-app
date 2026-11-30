// Arquivos .sql das migrações são importados como texto (ver babel.config.js).
declare module '*.sql' {
  const content: string;
  export default content;
}
