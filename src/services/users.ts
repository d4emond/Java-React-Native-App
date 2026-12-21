// Client-side entry point. The real code is in ./users.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './users.impl';
export { insertUser } from './users.impl';
export type { FirstAdministratorInput, UserInput } from './users.impl';
export const login = rpc('users', 'login', false) as typeof impl.login;
export const hasAccounts = rpc('users', 'hasAccounts', false) as typeof impl.hasAccounts;
export const createFirstAdministrator = rpc('users', 'createFirstAdministrator', false) as typeof impl.createFirstAdministrator;
export const createUser = rpc('users', 'createUser', true) as typeof impl.createUser;
export const updateUser = rpc('users', 'updateUser', true) as typeof impl.updateUser;
export const setUserActive = rpc('users', 'setUserActive', true) as typeof impl.setUserActive;
export const resetPassword = rpc('users', 'resetPassword', true) as typeof impl.resetPassword;
