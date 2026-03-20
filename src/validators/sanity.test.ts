import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateSanity } from './sanity';
import type { InvoiceExtraction } from '../schema';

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

describe('validateSanity — passes', () => {
  it('returns no issues when discount is 5% of total', () => {
    const issues = validateSanity(base({
      totalAmount: 1000,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 50 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('passes at the 10% boundary exactly', () => {
    const issues = validateSanity(base({
      totalAmount: 1000,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 10, days: null, dueDate: null, amount: 100 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when discountAmount is null', () => {
    const issues = validateSanity(base({
      totalAmount: 1000,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: null },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when totalAmount is null', () => {
    const issues = validateSanity(base({
      totalAmount: null,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 50 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when totalAmount is 0 (avoid divide by zero)', () => {
    const issues = validateSanity(base({
      totalAmount: 0,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: null, amount: 5 },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when paymentTerms is null', () => {
    const issues = validateSanity(base({ totalAmount: 1000, paymentTerms: null }));
    assert.deepEqual(issues, []);
  });
});

describe('validateSanity — fails', () => {
  it('returns an issue when discount exceeds 10% of total', () => {
    const issues = validateSanity(base({
      totalAmount: 1000,
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 15, days: null, dueDate: null, amount: 101 },
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.discountTerm.amount');
  });
});
