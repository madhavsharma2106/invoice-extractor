import type { InvoiceExtraction } from '../schema';
import { enrichDates } from './dates';
import { enrichDiscount } from './discount';

/**
 * Runs all enrichers in sequence.
 * Dates must run first so discount enrichment has fully populated date fields.
 */
export function enrichInvoice(invoice: InvoiceExtraction): InvoiceExtraction {
  const withDates = enrichDates(invoice);
  return enrichDiscount(withDates);
}
