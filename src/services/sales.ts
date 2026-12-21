// Client-side entry point. The real code is in ./sales.impl and runs on the server (see api/rpc.ts);
// functions that take a database call it over HTTPS. Everything else is re-exported unchanged.
import { rpc } from '../rpc/client';
import type * as impl from './sales.impl';
export { InsufficientStockError, PAYMENT_METHODS, applyRefund, recordSale, sellableBatches } from './sales.impl';
export type { CartLine, CheckoutInput, CheckoutResult, PaymentMethod, PrescriptionInput, RefundInput } from './sales.impl';
export const checkout = rpc('sales', 'checkout', true) as typeof impl.checkout;
export const recordPrescription = rpc('sales', 'recordPrescription', true) as typeof impl.recordPrescription;
export const refundOrder = rpc('sales', 'refundOrder', true) as typeof impl.refundOrder;
