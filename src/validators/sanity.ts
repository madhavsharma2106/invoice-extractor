import type { InvoiceExtraction } from '../schema';
import type { ValidationIssue } from './types';

export function validateSanity(invoice: InvoiceExtraction): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const amount = invoice.paymentTerms?.discountTerm?.amount;
  const total = invoice.totalAmount;

  if (amount !== null && amount !== undefined && total !== null && total !== undefined && total > 0) {
    const ratio = amount / total;
    if (ratio > 0.1) {
      const pct = Math.round(ratio * 1000) / 10;
      issues.push({
        field: 'paymentTerms.discountTerm.amount',
        message:
          `Discount amount ${amount} is ${pct}% of total ${total} — suspiciously large (expected 1–5%)`,
      });
    }
  }

  return issues;
}
