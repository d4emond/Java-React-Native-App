// Client-side entry point. The real code is in ./catalog.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './catalog.impl';
export { DOSAGE_FORMS } from './catalog.impl';
export type { CategoryInput, CustomerInput, DosageForm, MedicineInput, SupplierInput } from './catalog.impl';
export const createCategory = rpc('catalog', 'createCategory', true) as typeof impl.createCategory;
export const updateCategory = rpc('catalog', 'updateCategory', true) as typeof impl.updateCategory;
export const setCategoryActive = rpc('catalog', 'setCategoryActive', true) as typeof impl.setCategoryActive;
export const createMedicine = rpc('catalog', 'createMedicine', true) as typeof impl.createMedicine;
export const updateMedicine = rpc('catalog', 'updateMedicine', true) as typeof impl.updateMedicine;
export const setMedicineActive = rpc('catalog', 'setMedicineActive', true) as typeof impl.setMedicineActive;
export const importEmonosMedicines = rpc('catalog', 'importEmonosMedicines', true) as typeof impl.importEmonosMedicines;
export const createSupplier = rpc('catalog', 'createSupplier', true) as typeof impl.createSupplier;
export const updateSupplier = rpc('catalog', 'updateSupplier', true) as typeof impl.updateSupplier;
export const setSupplierActive = rpc('catalog', 'setSupplierActive', true) as typeof impl.setSupplierActive;
export const createCustomer = rpc('catalog', 'createCustomer', true) as typeof impl.createCustomer;
export const updateCustomer = rpc('catalog', 'updateCustomer', true) as typeof impl.updateCustomer;
export const deleteCustomer = rpc('catalog', 'deleteCustomer', true) as typeof impl.deleteCustomer;
