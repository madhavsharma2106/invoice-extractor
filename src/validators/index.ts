import type { InvoiceExtraction } from '../schema';
import { validateDiscountAmount } from './discountAmount';
import { validateDateConsistency } from './dateConsistency';
import { validateSanity } from './sanity';

export type { ValidationIssue } from './types';

export function validateInvoice(invoice: InvoiceExtraction) {
  return [
    ...validateDiscountAmount(invoice),
    ...validateDateConsistency(invoice),
    ...validateSanity(invoice),
  ];
}
