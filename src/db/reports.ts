// Client-side entry point. The real code is in ./reports.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './reports.impl';
export { REPORTS } from './reports.impl';
export type { ReportRange, ReportResult } from './reports.impl';
export const runReport = rpc('reports', 'runReport', true) as typeof impl.runReport;
