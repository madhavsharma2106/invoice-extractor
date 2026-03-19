import type { InvoiceExtraction } from '../schema';
import { computeDiscountableAmount } from '../enrichers/discount';
import type { ValidationIssue } from './types';

export function validateDiscountAmount(invoice: InvoiceExtraction): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const disc = invoice.paymentTerms?.discountTerm;
  if (!disc) return issues;

  const { percentage, amount } = disc;
  const discountableAmount = computeDiscountableAmount(invoice.lineItems);

  if (percentage !== null && amount !== null && discountableAmount !== null) {
    const expected = (discountableAmount * percentage) / 100;
    if (Math.abs(amount - expected) > 0.02) {
      issues.push({
        field: 'paymentTerms.discountTerm.amount',
        message:
          `Discount amount ${amount} does not match ${percentage}% of discountable base ` +
          `${discountableAmount} (expected ~${Math.round(expected * 100) / 100}, tolerance ±0.02)`,
      });
    }
  }

  return issues;
}
