// Client-side entry point. The real code is in ./settings.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './settings.impl';
export { writeSetting } from './settings.impl';
export type { Settings } from './settings.impl';
export const getSettings = rpc('settings', 'getSettings', false) as typeof impl.getSettings;
export const updateSetting = rpc('settings', 'updateSetting', true) as typeof impl.updateSetting;
