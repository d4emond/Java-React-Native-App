// Client-side entry point. The real code is in ./inventory.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './inventory.impl';
export { insertBatch, today } from './inventory.impl';
export type { ReceiveInput } from './inventory.impl';
export const receiveBatch = rpc('inventory', 'receiveBatch', true) as typeof impl.receiveBatch;
export const adjustStock = rpc('inventory', 'adjustStock', true) as typeof impl.adjustStock;
export const writeOffStock = rpc('inventory', 'writeOffStock', true) as typeof impl.writeOffStock;
export const setBatchActive = rpc('inventory', 'setBatchActive', true) as typeof impl.setBatchActive;
