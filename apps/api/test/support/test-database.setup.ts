import { assertTestDatabase } from './test-database-url.js';

// Fails closed: a worker that would use any other database aborts before a test runs.
assertTestDatabase(process.env);
