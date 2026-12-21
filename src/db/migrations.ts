// Client-side entry point. The real code is in ./migrations.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './migrations.impl';
export { MIGRATIONS, NewerSchemaError, SCHEMA_VERSION, configureConnection, migrate, schemaVersion } from './migrations.impl';
export type { ConnectionOptions, Migration, MigrationResult } from './migrations.impl';
export const resetDatabase = rpc('migrations', 'resetDatabase', false) as typeof impl.resetDatabase;
