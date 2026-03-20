import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enrichDiscount } from './discount';
import type { InvoiceExtraction } from '../schema';

function lineItem(amount: number, discountEligible: boolean): NonNullable<InvoiceExtraction['lineItems']>[number] {
  return { description: 'Item', quantity: 1, unit: null, unitPrice: amount, amount, discountEligible };
}

function base(overrides: Partial<InvoiceExtraction> = {}): InvoiceExtraction {
  return {
    invoiceNumber: null,
    invoiceDate: '2025-09-15',
    dueDate: null,
    totalAmount: null,
    currency: null,
    lineItems: null,
    paymentTerms: null,
    ...overrides,
  };
}

describe('enrichDiscount — derives amount from percentage', () => {
  it('calculates amount when percentage is set and amount is null', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1460, true), lineItem(187.5, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, 36.5);
  });

  it('rounds amount to 2 decimal places', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1513.5, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 3, days: null, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, 45.41);
  });

  it('only counts discountEligible items in the base', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1000, true), lineItem(500, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 10, days: null, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, 100); // 10% of 1000, not 1500
  });
});

describe('enrichDiscount — derives percentage from amount', () => {
  it('calculates percentage when amount is set and percentage is null', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: null as unknown as number, days: null, dueDate: null, amount: 36.5 },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.percentage, 2.5);
  });
});

describe('enrichDiscount — no-op cases', () => {
  it('does not overwrite amount when already set', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1000, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 3, days: null, dueDate: null, amount: 99 },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, 99);
  });

  it('does nothing when lineItems is null', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: null,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, null);
  });

  it('does nothing when discountTerm is null', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(1000, true)],
      paymentTerms: { netTerm: null, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.discountTerm, null);
  });

  it('derives amount as 0 when all items are ineligible', () => {
    const { invoice: result } = enrichDiscount(base({
      lineItems: [lineItem(500, false), lineItem(300, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.amount, 0);
  });
});
