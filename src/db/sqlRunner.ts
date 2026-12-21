// Client-side entry point. The real code is in ./sqlRunner.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './sqlRunner.impl';
export { commandOf, splitStatements } from './sqlRunner.impl';
export type { ColumnInfo, DatabaseInfo, ForeignKeyInfo, HealthReport, HistoryEntry, PlanStep, RunOutcome, StatementResult, TableInfo } from './sqlRunner.impl';
export const runScript = rpc('sqlRunner', 'runScript', false) as typeof impl.runScript;
export const addHistory = rpc('sqlRunner', 'addHistory', false) as typeof impl.addHistory;
export const listHistory = rpc('sqlRunner', 'listHistory', false) as typeof impl.listHistory;
export const clearHistory = rpc('sqlRunner', 'clearHistory', false) as typeof impl.clearHistory;
export const listTables = rpc('sqlRunner', 'listTables', false) as typeof impl.listTables;
export const describeTable = rpc('sqlRunner', 'describeTable', false) as typeof impl.describeTable;
export const readTablePage = rpc('sqlRunner', 'readTablePage', false) as typeof impl.readTablePage;
export const listTriggers = rpc('sqlRunner', 'listTriggers', false) as typeof impl.listTriggers;
export const explainQueryPlan = rpc('sqlRunner', 'explainQueryPlan', false) as typeof impl.explainQueryPlan;
export const databaseInfo = rpc('sqlRunner', 'databaseInfo', false) as typeof impl.databaseInfo;
export const checkDatabase = rpc('sqlRunner', 'checkDatabase', false) as typeof impl.checkDatabase;
export const optimizeDatabase = rpc('sqlRunner', 'optimizeDatabase', false) as typeof impl.optimizeDatabase;
export const compactDatabase = rpc('sqlRunner', 'compactDatabase', false) as typeof impl.compactDatabase;
