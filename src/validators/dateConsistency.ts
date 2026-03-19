import type { InvoiceExtraction } from '../schema';
import { addDays } from '../enrichers/dates';
import type { ValidationIssue } from './types';

export function validateDateConsistency(invoice: InvoiceExtraction): ValidationIssue[] {
  const issues: ValidationIssue[] = [];

  if (!invoice.invoiceDate) return issues;
  const base = new Date(invoice.invoiceDate);

  const net = invoice.paymentTerms?.netTerm;
  if (net && net.days !== null && net.dueDate !== null) {
    const computed = addDays(base, net.days);
    if (computed !== net.dueDate) {
      issues.push({
        field: 'paymentTerms.netTerm.dueDate',
        message:
          `Net due date ${net.dueDate} does not match invoiceDate ${invoice.invoiceDate} + ${net.days} days (expected ${computed})`,
      });
    }
  }

  const disc = invoice.paymentTerms?.discountTerm;
  if (disc && disc.days !== null && disc.dueDate !== null) {
    const computed = addDays(base, disc.days);
    if (computed !== disc.dueDate) {
      issues.push({
        field: 'paymentTerms.discountTerm.dueDate',
        message:
          `Discount due date ${disc.dueDate} does not match invoiceDate ${invoice.invoiceDate} + ${disc.days} days (expected ${computed})`,
      });
    }
  }

  return issues;
}
