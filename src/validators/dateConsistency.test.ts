import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { validateDateConsistency } from './dateConsistency';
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

describe('validateDateConsistency — netTerm', () => {
  it('returns no issues when netDays + netDueDate are consistent', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: { days: 30, dueDate: '2025-10-15' },
        discountTerm: null,
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns an issue when netDueDate contradicts netDays', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: { days: 30, dueDate: '2025-10-20' }, // should be 2025-10-15
        discountTerm: null,
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.netTerm.dueDate');
  });

  it('returns no issues when days is null', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: { days: null, dueDate: '2025-10-15' },
        discountTerm: null,
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns no issues when dueDate is null', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: { days: 30, dueDate: null },
        discountTerm: null,
      },
    }));
    assert.deepEqual(issues, []);
  });
});

describe('validateDateConsistency — discountTerm', () => {
  it('returns no issues when discountDays + discountDueDate are consistent', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: 10, dueDate: '2025-09-25', amount: null },
      },
    }));
    assert.deepEqual(issues, []);
  });

  it('returns an issue when discountDueDate contradicts discountDays', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: 10, dueDate: '2025-09-30', amount: null }, // should be 2025-09-25
      },
    }));
    assert.equal(issues.length, 1);
    assert.equal(issues[0]!.field, 'paymentTerms.discountTerm.dueDate');
  });

  it('returns no issues when discountTerm is null', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: { netTerm: null, discountTerm: null },
    }));
    assert.deepEqual(issues, []);
  });
});

describe('validateDateConsistency — invoiceDate missing', () => {
  it('returns no issues when invoiceDate is null', () => {
    const issues = validateDateConsistency({
      ...base(),
      invoiceDate: null,
      paymentTerms: {
        netTerm: { days: 30, dueDate: '2025-10-20' },
        discountTerm: null,
      },
    });
    assert.deepEqual(issues, []);
  });
});

describe('validateDateConsistency — multiple issues', () => {
  it('returns issues for both netTerm and discountTerm when both are wrong', () => {
    const issues = validateDateConsistency(base({
      paymentTerms: {
        netTerm: { days: 30, dueDate: '2025-10-20' },
        discountTerm: { percentage: 2.5, days: 10, dueDate: '2025-09-30', amount: null },
      },
    }));
    assert.equal(issues.length, 2);
  });
});
