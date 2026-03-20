import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateDiscountAmount } from './discountAmount';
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

describe('validateDiscountAmount — passes', () => {
  it('returns no issues when values agree', () => {
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true), lineItem(187.5, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 36.5 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('passes when delta is within tolerance (0.01)', () => {
    // expected = 2.5% of 1460 = 36.5; amount = 36.49 → delta = 0.01
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 36.49 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when amount is null', () => {
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: null },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when percentage is null', () => {
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: null as unknown as number, days: null, dueDate: null, amount: 36.5 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when lineItems is null', () => {
    const issues = validateDiscountAmount(base({
      lineItems: null,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 36.5 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when discountTerm is null', () => {
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: { netTerm: null, discountTerm: null },
    }));
    assert.deepEqual(issues, []);
  });

  it('passes when all items ineligible and amount is 0', () => {
    // discountableAmount = 0; expected = 2.5% of 0 = 0; amount = 0
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(500, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 0 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('passes with correct amount using only eligible items', () => {
    // discountableAmount = 1000 (not 1500); expected = 10% of 1000 = 100
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1000, true), lineItem(500, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 10, days: null, dueDate: null, amount: 100 },
      },
    }));
    assert.deepEqual(issues, []);
  });
});

describe('validateDiscountAmount — fails', () => {
  it('returns an issue when delta exceeds 0.02', () => {
    // expected = 2.5% of 1460 = 36.5; amount = 36.479 → delta ≈ 0.021
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1460, true)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 36.479 },
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.discountTerm.amount');
  });

  it('returns an issue when all items ineligible but amount is non-zero', () => {
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(500, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 5 },
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.discountTerm.amount');
  });

  it('flags amount calculated against full total instead of eligible-only', () => {
    // discountableAmount = 1000; expected = 100; amount = 150 (wrong: 10% of 1500)
    const issues = validateDiscountAmount(base({
      lineItems: [lineItem(1000, true), lineItem(500, false)],
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 10, days: null, dueDate: null, amount: 150 },
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.discountTerm.amount');
  });
});
