/** Pruebas unitarias: reglas de negocio puras, sin base de datos. */
module.exports = {
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/test/unit/**/*.spec.ts'],
  // @nestjs/schedule 12 solo se publica como ESM: ts-jest lo pasa a CommonJS.
  transform: { '^.+\\.[tj]s$': ['ts-jest', { tsconfig: 'tsconfig.json', diagnostics: { ignoreCodes: [151002] } }] },
  transformIgnorePatterns: ['/node_modules/(?!(\\.pnpm/@nestjs\\+schedule[^/]*/node_modules/)?@nestjs/schedule/)'],
};
