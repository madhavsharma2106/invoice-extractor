import type { InvoiceExtraction } from '../schema';
import { computeDiscountableAmount } from '../enrichers/discount';
import type { ValidationIssue } from './types';

export function validateDiscountAmount(invoice: InvoiceExtraction): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  const disc = invoice.paymentTerms?.discountTerm;
  if (!disc) return issues;

  const { percentage, amount } = disc;
  const discountableAmount = computeDiscountableAmount(invoice.lineItems);

  if (percentage !== null && amount !== null) {
    const expectedFromLineItems = discountableAmount !== null ? (discountableAmount * percentage) / 100 : null;
    const expectedFromTotal = invoice.totalAmount !== null ? (invoice.totalAmount * percentage) / 100 : null;

    const matchesLineItems = expectedFromLineItems !== null && Math.abs(amount - expectedFromLineItems) <= 0.02;
    const matchesTotal = expectedFromTotal !== null && Math.abs(amount - expectedFromTotal) <= 0.02;
    const canValidate = expectedFromLineItems !== null || expectedFromTotal !== null;

    if (canValidate && !matchesLineItems && !matchesTotal) {
      const baseDesc =
        discountableAmount !== null
          ? `discountable line items (${discountableAmount})`
          : 'total amount';
      const expected = expectedFromLineItems ?? expectedFromTotal ?? 0;
      issues.push({
        field: 'paymentTerms.discountTerm.amount',
        message:
          `Discount amount ${amount} does not match ${percentage}% of ${baseDesc} ` +
          `(expected ~${Math.round(expected * 100) / 100}, tolerance ±0.02)`,
      });
    }
  }

  return issues;
}
