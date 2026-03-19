import { z } from 'zod/v4';

export const InvoiceExtractionSchema = z.object({
  invoiceNumber: z.string().meta({ description: 'The invoice number' }).nullable(),
  invoiceDate: z.string().meta({ description: 'Invoice date in ISO format (YYYY-MM-DD)' }).nullable(),
  dueDate: z.string().meta({ description: 'Payment due date in ISO format (YYYY-MM-DD)' }).nullable(),
  paymentTerms: z.string().meta({ description: 'Payment terms as text' }).nullable(),
  totalAmount: z.number().meta({ description: 'Total invoice amount as number' }).nullable(),
  currency: z.string().meta({ description: 'ISO currency code (e.g., EUR, USD)' }).nullable(),
  lineItems: z.array(
    z.object({
      description: z.string().meta({ description: 'Description of the line item as shown on the invoice' }),
      quantity: z.number().nullable().meta({ description: 'Quantity ordered; null if not applicable (e.g., flat surcharges shown with "-")' }),
      unit: z.string().nullable().meta({ description: 'Unit of measure (e.g., "pcs", "m", "sets"); null if not shown' }),
      unitPrice: z.number().nullable().meta({ description: 'Price per unit; null if not shown on the invoice' }),
      amount: z.number().meta({ description: 'Total amount for this line item' }),
      discountEligible: z.boolean().meta({ description: 'Whether this item qualifies for early payment discount. Set to false for surcharges (copper, energy, fuel), freight and packaging fees, delivery charges, and any item the invoice explicitly excludes from discount calculations. Set to true for standard goods and services.' }),
    })
  ).nullable().meta({ description: 'All line items listed on the invoice; null if no itemized list is present' }),
});

export type InvoiceExtraction = z.infer<typeof InvoiceExtractionSchema>;
