import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { enrichDates } from './dates';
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

describe('enrichDates — netTerm', () => {
  it('derives netTerm.dueDate from days', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: { netTerm: { days: 30, dueDate: null }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.dueDate, '2025-10-15');
  });

  it('derives netTerm.days from dueDate', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: { netTerm: { days: null, dueDate: '2025-10-15' }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.days, 30);
  });

  it('leaves both fields unchanged when both are null', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: { netTerm: { days: null, dueDate: null }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.days, null);
    assert.equal(result.paymentTerms?.netTerm?.dueDate, null);
  });

  it('does not overwrite fields that are already set', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: { netTerm: { days: 30, dueDate: '2025-10-15' }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.days, 30);
    assert.equal(result.paymentTerms?.netTerm?.dueDate, '2025-10-15');
  });

  it('skips derivation when invoiceDate is null', () => {
    const { invoice: result } = enrichDates(base({
      invoiceDate: null,
      paymentTerms: { netTerm: { days: 30, dueDate: null }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.dueDate, null);
  });
});

describe('enrichDates — discountTerm', () => {
  it('derives discountTerm.dueDate from days', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: 10, dueDate: null, amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.dueDate, '2025-09-25');
  });

  it('derives discountTerm.days from dueDate', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: null, dueDate: '2025-09-25', amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.days, 10);
  });

  it('does not overwrite discountTerm fields already set', () => {
    const { invoice: result } = enrichDates(base({
      paymentTerms: {
        netTerm: null,
        discountTerm: { percentage: 2.5, days: 10, dueDate: '2025-09-25', amount: null },
      },
    }));
    assert.equal(result.paymentTerms?.discountTerm?.days, 10);
    assert.equal(result.paymentTerms?.discountTerm?.dueDate, '2025-09-25');
  });
});

describe('enrichDates — top-level dueDate fallback', () => {
  it('fills top-level dueDate from netTerm.dueDate when null', () => {
    const { invoice: result } = enrichDates(base({
      dueDate: null,
      paymentTerms: { netTerm: { days: null, dueDate: '2025-10-15' }, discountTerm: null },
    }));
    assert.equal(result.dueDate, '2025-10-15');
  });

  it('does not overwrite top-level dueDate when already set', () => {
    const { invoice: result } = enrichDates(base({
      dueDate: '2025-11-01',
      paymentTerms: { netTerm: { days: null, dueDate: '2025-10-15' }, discountTerm: null },
    }));
    assert.equal(result.dueDate, '2025-11-01');
  });

  it('derives netTerm.dueDate first, then uses it for top-level dueDate', () => {
    const { invoice: result } = enrichDates(base({
      dueDate: null,
      paymentTerms: { netTerm: { days: 30, dueDate: null }, discountTerm: null },
    }));
    assert.equal(result.paymentTerms?.netTerm?.dueDate, '2025-10-15');
    assert.equal(result.dueDate, '2025-10-15');
  });
});
