import type { InvoiceExtraction } from '../schema';
import { enrichDates, type EnrichResult } from './dates';
import { enrichDiscount } from './discount';

export type { EnrichResult };

/**
 * Runs all enrichers in sequence.
 * Dates must run first so discount enrichment has fully populated date fields.
 */
export function enrichInvoice(invoice: InvoiceExtraction): EnrichResult {
  const dates = enrichDates(invoice);
  const discount = enrichDiscount(dates.invoice);
  return {
    invoice: discount.invoice,
    derived: [...dates.derived, ...discount.derived],
  };
}
