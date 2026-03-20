import type { InvoiceExtraction } from '../schema';
import type { EnrichResult } from './dates';

const round2 = (n: number) => Math.round(n * 100) / 100;
const round4 = (n: number) => Math.round(n * 10000) / 10000;

export function computeDiscountableAmount(
  lineItems: InvoiceExtraction['lineItems'],
): number | null {
  return (
    lineItems
      ?.filter((li) => li.discountEligible)
      .reduce((sum, li) => sum + li.amount, 0) ?? null
  );
}

/**
 * Derives missing discount amount or percentage from eligible line items.
 * discountableAmount = sum of lineItems where discountEligible === true.
 * Only populates null fields — never overwrites explicit LLM-extracted values.
 */
export function enrichDiscount(invoice: InvoiceExtraction): EnrichResult {
  const result = structuredClone(invoice);
  const derived: string[] = [];

  const discountableAmount = computeDiscountableAmount(result.lineItems);

  const disc = result.paymentTerms?.discountTerm;
  if (disc && discountableAmount !== null) {
    if (disc.amount === null && disc.percentage !== null) {
      disc.amount = round2((discountableAmount * disc.percentage) / 100);
      derived.push('paymentTerms.discountTerm.amount');
    } else if (disc.percentage === null && disc.amount !== null && discountableAmount !== 0) {
      disc.percentage = round4((disc.amount / discountableAmount) * 100);
      derived.push('paymentTerms.discountTerm.percentage');
    }
  }

  return { invoice: result, derived };
}
