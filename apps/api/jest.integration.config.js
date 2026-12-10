/** Pruebas de integración: API real (NestJS) + PostgreSQL de pruebas (TEST_DATABASE_URL). */
module.exports = {
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/test/integration/**/*.spec.ts'],
  // @nestjs/schedule 12 solo se publica como ESM: ts-jest lo pasa a CommonJS.
  transform: { '^.+\\.[tj]s$': ['ts-jest', { tsconfig: 'tsconfig.json', diagnostics: { ignoreCodes: [151002] } }] },
  transformIgnorePatterns: ['/node_modules/(?!(\\.pnpm/@nestjs\\+schedule[^/]*/node_modules/)?@nestjs/schedule/)'],
  globalSetup: '<rootDir>/test/integration/global-setup.ts',
  globalTeardown: '<rootDir>/test/integration/global-teardown.ts',
  setupFiles: ['<rootDir>/test/integration/env.ts'],
  testTimeout: 30000,
};
