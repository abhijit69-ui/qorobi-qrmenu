import { formatCurrency } from '@/lib/utils';

export interface PrintableOrder {
  short_code: string;
  order_number: string;
  table_number: string | null;
  special_instructions: string | null;
  created_at: string;
  items_snapshot: {
    items: Array<{
      name: string;
      quantity: number;
      price: string;
      tax_percent: string;
      special_instructions: string | null;
    }>;
  };
}

export function printReceipt(
  order: PrintableOrder,
  currency: string,
  branchName?: string,
): void {
  const items = order.items_snapshot?.items ?? [];
  const subtotal = items.reduce((s, i) => s + parseFloat(i.price) * i.quantity, 0);
  const totalTax = items.reduce(
    (s, i) => s + parseFloat(i.price) * (parseFloat(i.tax_percent) / 100) * i.quantity,
    0,
  );
  const total = subtotal + totalTax;

  const date = new Date(order.created_at).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const itemRows = items
    .map((i) => {
      const base = parseFloat(i.price) * i.quantity;
      const tax = base * (parseFloat(i.tax_percent) / 100);
      return `
        <div class="row">
          <span>${i.quantity}&times; ${esc(i.name)}</span>
          <span>${formatCurrency(base + tax, currency)}</span>
        </div>
        ${tax > 0 ? `<div class="note">incl. ${formatCurrency(tax, currency)} tax</div>` : ''}
        ${i.special_instructions ? `<div class="note">&#8627; ${esc(i.special_instructions)}</div>` : ''}
      `;
    })
    .join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Receipt #${order.short_code}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Courier New', Courier, monospace; font-size: 13px; max-width: 300px; margin: 0 auto; padding: 16px; color: #111; }
    h1 { font-size: 16px; font-weight: bold; text-align: center; margin-bottom: 4px; }
    .sep { border: none; border-top: 1px dashed #555; margin: 8px 0; }
    .meta { font-size: 11px; color: #444; margin-bottom: 3px; }
    .row { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; margin: 5px 0; }
    .row span:first-child { flex: 1; }
    .note { font-size: 10px; color: #666; padding-left: 14px; margin-bottom: 2px; }
    .total-row { display: flex; justify-content: space-between; font-weight: bold; font-size: 15px; margin: 6px 0 2px; }
    .footer { text-align: center; font-size: 11px; color: #555; margin-top: 10px; line-height: 1.6; }
    @media print { body { padding: 8px; } }
  </style>
</head>
<body>
  ${branchName ? `<h1>${esc(branchName)}</h1>` : ''}
  <hr class="sep" />
  <div class="meta">Order <strong>#${order.short_code}</strong></div>
  ${order.order_number ? `<div class="meta">Ticket: ${order.order_number}</div>` : ''}
  ${order.table_number ? `<div class="meta">Table: ${esc(order.table_number)}</div>` : ''}
  <div class="meta">${date}</div>
  <hr class="sep" />
  ${itemRows}
  <hr class="sep" />
  <div class="row"><span>Subtotal</span><span>${formatCurrency(subtotal, currency)}</span></div>
  ${totalTax > 0 ? `<div class="row"><span>Tax</span><span>${formatCurrency(totalTax, currency)}</span></div>` : ''}
  <hr class="sep" />
  <div class="total-row"><span>TOTAL</span><span>${formatCurrency(total, currency)}</span></div>
  <hr class="sep" />
  ${order.special_instructions ? `<div class="note">Note: ${esc(order.special_instructions)}</div><hr class="sep" />` : ''}
  <div class="footer">Payment received &bull; Thank you!</div>
</body>
</html>`;

  const popup = window.open('', '_blank', 'width=340,height=560,menubar=no,toolbar=no,scrollbars=yes');
  if (!popup) return;
  popup.document.write(html);
  popup.document.close();
  popup.focus();
  setTimeout(() => {
    popup.print();
    popup.onafterprint = () => popup.close();
  }, 250);
}

function esc(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
