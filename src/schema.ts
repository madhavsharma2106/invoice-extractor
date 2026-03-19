import { z } from "zod/v4";

export const InvoiceExtractionSchema = z.object({
  invoiceNumber: z
    .string()
    .meta({ description: "The invoice number" })
    .nullable(),
  invoiceDate: z
    .string()
    .meta({ description: "Invoice date in ISO format (YYYY-MM-DD)" })
    .nullable(),
  dueDate: z
    .string()
    .meta({
      description:
        'Payment due date converted to ISO format (YYYY-MM-DD). Only if a due date is explicitly written on the invoice (in any format, e.g. "19.09.2025", "Sep 19 2025"); null otherwise — do not infer or calculate.',
    })
    .nullable(),
  paymentTerms: z
    .object({
      netTerm: z
        .object({
          days: z
            .number()
            .nullable()
            .meta({
              description:
                'Number of days until net payment is due (e.g., 30), only if a day count is explicitly written on the invoice (e.g., "30 days net", "45 Tage netto"). Use 0 only if the invoice explicitly says immediate payment ("sofort"). Null if no day count is stated — do not calculate from dates.',
            }),
          dueDate: z
            .string()
            .nullable()
            .meta({
              description:
                "Net payment due date converted to ISO format (YYYY-MM-DD). Only if a specific date is explicitly written on the invoice (in any format). Null if no date is stated — do not calculate from days.",
            }),
        })
        .nullable()
        .meta({
          description:
            "The standard (no-discount) payment term; null if the invoice has no net term",
        }),
      discountTerm: z
        .object({
          percentage: z
            .number()
            .meta({
              description:
                "Early payment discount percentage (e.g., 2.5 for 2.5%), only if explicitly written on the invoice",
            }),
          days: z
            .number()
            .nullable()
            .meta({
              description:
                "Number of days within which discount applies, only if a day count is explicitly written on the invoice. Null if only a date is given — do not calculate from dates.",
            }),
          dueDate: z
            .string()
            .nullable()
            .meta({
              description:
                "Discount deadline converted to ISO format (YYYY-MM-DD). Only if a specific date is explicitly written on the invoice (in any format). Null if only a day count is given — do not calculate from days.",
            }),
          amount: z
            .number()
            .nullable()
            .meta({
              description:
                "Discount amount in invoice currency — the amount DEDUCTED from the total. NOT the post-discount payment amount. Some invoices show the remaining amount to pay after discount instead of the discount itself; in that case compute discount = total - post_discount_amount. Null if not determinable.",
            }),
        })
        .nullable()
        .meta({
          description:
            "Early payment discount term; null if the invoice offers no discount",
        }),
    })
    .nullable()
    .meta({
      description: "Structured payment terms extracted from the invoice",
    }),
  totalAmount: z
    .number()
    .meta({ description: "Total invoice amount as number" })
    .nullable(),
  currency: z
    .string()
    .meta({ description: "ISO currency code (e.g., EUR, USD)" })
    .nullable(),
  lineItems: z
    .array(
      z.object({
        description: z
          .string()
          .meta({
            description: "Description of the line item as shown on the invoice",
          }),
        quantity: z
          .number()
          .nullable()
          .meta({
            description:
              'Quantity ordered; null if not applicable (e.g., flat surcharges shown with "-")',
          }),
        unit: z
          .string()
          .nullable()
          .meta({
            description:
              'Unit of measure (e.g., "pcs", "m", "sets"); null if not shown',
          }),
        unitPrice: z
          .number()
          .nullable()
          .meta({
            description: "Price per unit; null if not shown on the invoice",
          }),
        amount: z
          .number()
          .meta({ description: "Total amount for this line item" }),
        discountEligible: z
          .boolean()
          .meta({
            description:
              "Whether this item qualifies for early payment discount. Set to false for surcharges (copper, energy, fuel), freight and packaging fees, delivery charges, and any item the invoice explicitly excludes from discount calculations. Set to true for standard goods and services.",
          }),
      }),
    )
    .nullable()
    .meta({
      description:
        "All line items listed on the invoice; null if no itemized list is present",
    }),
});

export type InvoiceExtraction = z.infer<typeof InvoiceExtractionSchema>;
