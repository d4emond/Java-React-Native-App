// Client-side entry point. The real code is in ./repository.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './repository.impl';
export { findByBarcode, getMedicine } from './repository.impl';
export type { Batch, BatchState, BatchView, Category, Customer, DashboardStats, Medicine, MedicineFilter, Movement, OrderFilter, OrderLine, OrderStatus, OrderSummary, StockState, Supplier, User } from './repository.impl';
export const listCategories = rpc('repository', 'listCategories', false) as typeof impl.listCategories;
export const listSuppliers = rpc('repository', 'listSuppliers', false) as typeof impl.listSuppliers;
export const listMedicines = rpc('repository', 'listMedicines', false) as typeof impl.listMedicines;
export const listBatches = rpc('repository', 'listBatches', false) as typeof impl.listBatches;
export const getBatch = rpc('repository', 'getBatch', false) as typeof impl.getBatch;
export const listMovements = rpc('repository', 'listMovements', false) as typeof impl.listMovements;
export const listCustomers = rpc('repository', 'listCustomers', false) as typeof impl.listCustomers;
export const listOrders = rpc('repository', 'listOrders', false) as typeof impl.listOrders;
export const getOrderDetail = rpc('repository', 'getOrderDetail', false) as typeof impl.getOrderDetail;
export const listUsers = rpc('repository', 'listUsers', false) as typeof impl.listUsers;
export const getDashboard = rpc('repository', 'getDashboard', false) as typeof impl.getDashboard;
export const integrityIssues = rpc('repository', 'integrityIssues', false) as typeof impl.integrityIssues;
export const databaseCounts = rpc('repository', 'databaseCounts', false) as typeof impl.databaseCounts;
