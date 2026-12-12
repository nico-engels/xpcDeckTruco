import process from 'process';

/** @type {import('ts-jest').JestConfigWithTsJest} **/
export default {
  testEnvironment: 'node',
  transform: {
    '^.+.tsx?$': ['ts-jest', {}],
  },
  verbose: true,
  moduleNameMapper: {
    '^@app/(.*)$': '<rootDir>/src/$1',
    '^@test/(.*)$': '<rootDir>/tests/common/$1',
    '^@usecase/(.*)$': '<rootDir>/src/usecase/$1',
  },
  testPathIgnorePatterns: [
    "<rootDir>/dist/",
  ],
};

// Main repository (none or typeorm-sqlite)
process.env.MAIN_PERSISTENCE = 'none';
