import type { InvoiceExtraction } from '../schema';

export interface EnrichResult {
  invoice: InvoiceExtraction;
  derived: string[];
}

export function addDays(base: Date, days: number): string {
  const result = new Date(base);
  result.setDate(result.getDate() + days);
  return result.toISOString().slice(0, 10);
}

function diffDays(base: Date, target: Date): number {
  const ms = target.getTime() - base.getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

/**
 * Fills in missing date ↔ day-count pairs using invoiceDate as the base.
 * Only populates null fields — never overwrites explicit LLM-extracted values.
 */
export function enrichDates(invoice: InvoiceExtraction): EnrichResult {
  const result = structuredClone(invoice);
  const derived: string[] = [];
  const base = invoice.invoiceDate ? new Date(invoice.invoiceDate) : null;

  const net = result.paymentTerms?.netTerm;
  if (net && base) {
    if (net.days !== null && net.dueDate === null) {
      net.dueDate = addDays(base, net.days);
      derived.push('paymentTerms.netTerm.dueDate');
    } else if (net.dueDate !== null && net.days === null) {
      net.days = diffDays(base, new Date(net.dueDate));
      derived.push('paymentTerms.netTerm.days');
    }
  }

  const disc = result.paymentTerms?.discountTerm;
  if (disc && base) {
    if (disc.days !== null && disc.dueDate === null) {
      disc.dueDate = addDays(base, disc.days);
      derived.push('paymentTerms.discountTerm.dueDate');
    } else if (disc.dueDate !== null && disc.days === null) {
      disc.days = diffDays(base, new Date(disc.dueDate));
      derived.push('paymentTerms.discountTerm.days');
    }
  }

  // Top-level dueDate fallback from netTerm
  if (result.dueDate === null && net?.dueDate) {
    result.dueDate = net.dueDate;
    derived.push('dueDate');
  }

  return { invoice: result, derived };
}
