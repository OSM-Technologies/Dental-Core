import {
  assertTestEnvironment,
  loadTestEnv,
} from './test-environment';

loadTestEnv();
assertTestEnvironment('integration test suite');
