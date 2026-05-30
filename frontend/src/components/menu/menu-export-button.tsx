'use client';

import { useState } from 'react';
import { Download, Printer, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';
import { downloadMenuCsv } from '@/lib/api/menu';
import type { CategoryWithItems } from '@/types/api';
import { formatCurrency } from '@/lib/utils';

interface MenuExportButtonProps {
  branchId: string;
  branchName: string;
  currency: string;
  menuData: CategoryWithItems[] | undefined;
}

export function MenuExportButton({ branchId, branchName, currency, menuData }: MenuExportButtonProps) {
  const [csvLoading, setCsvLoading] = useState(false);

  async function handleCsvDownload() {
    setCsvLoading(true);
    try {
      await downloadMenuCsv(branchId);
    } catch {
      toast.error('Failed to download CSV');
    } finally {
      setCsvLoading(false);
    }
  }

  function handlePdfPrint() {
    if (!menuData?.length) {
      toast.error('No menu data to print');
      return;
    }

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${branchName} — Menu</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Georgia, serif; color: #111; padding: 32px; max-width: 800px; margin: 0 auto; }
    h1 { font-size: 28px; font-weight: bold; margin-bottom: 4px; }
    .subtitle { font-size: 13px; color: #666; margin-bottom: 32px; }
    .category { margin-bottom: 28px; break-inside: avoid; }
    .category-name { font-size: 16px; font-weight: bold; text-transform: uppercase;
      letter-spacing: 0.08em; border-bottom: 1.5px solid #111; padding-bottom: 6px; margin-bottom: 12px; }
    .item { display: flex; justify-content: space-between; align-items: baseline;
      gap: 12px; padding: 6px 0; border-bottom: 1px dotted #ddd; }
    .item:last-child { border-bottom: none; }
    .item-left { flex: 1; }
    .item-name { font-size: 14px; font-weight: 600; }
    .item-desc { font-size: 12px; color: #555; margin-top: 2px; }
    .item-tags { font-size: 11px; color: #888; margin-top: 2px; }
    .item-right { text-align: right; white-space: nowrap; }
    .item-price { font-size: 14px; font-weight: 600; }
    .item-tax { font-size: 11px; color: #888; }
    .unavailable { opacity: 0.45; }
    @media print {
      body { padding: 16px; }
      @page { margin: 16mm; }
    }
  </style>
</head>
<body>
  <h1>${branchName}</h1>
  <p class="subtitle">Menu — printed ${new Date().toLocaleDateString()}</p>
  ${menuData.map((cat) => `
  <div class="category">
    <div class="category-name">${cat.name?.en ?? cat.name}</div>
    ${cat.items.map((item) => {
      const taxAmt = item.tax_percent > 0
        ? `<div class="item-tax">+${formatCurrency(item.price * item.tax_percent / 100, currency)} tax</div>`
        : '';
      const tags = item.tags?.length ? `<div class="item-tags">${item.tags.join(' · ')}</div>` : '';
      const desc = item.description?.en ? `<div class="item-desc">${item.description.en}</div>` : '';
      return `
    <div class="item${item.is_available ? '' : ' unavailable'}">
      <div class="item-left">
        <div class="item-name">${item.name?.en ?? item.name}${item.is_available ? '' : ' <span style="font-size:11px;color:#999">(unavailable)</span>'}</div>
        ${desc}${tags}
      </div>
      <div class="item-right">
        <div class="item-price">${formatCurrency(item.price, currency)}</div>
        ${taxAmt}
      </div>
    </div>`;
    }).join('')}
  </div>`).join('')}
</body>
</html>`;

    const win = window.open('', '_blank');
    if (!win) { toast.error('Pop-up blocked — please allow pop-ups for this site'); return; }
    win.document.write(html);
    win.document.close();
    win.focus();
    win.print();
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant='outline' size='sm' className='text-xs gap-1.5'>
          <Download className='w-3.5 h-3.5' />
          Export
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end'>
        <DropdownMenuItem onClick={handleCsvDownload} disabled={csvLoading}>
          {csvLoading ? <Loader2 className='w-4 h-4 mr-2 animate-spin' /> : <Download className='w-4 h-4 mr-2' />}
          Download CSV
        </DropdownMenuItem>
        <DropdownMenuItem onClick={handlePdfPrint}>
          <Printer className='w-4 h-4 mr-2' />
          Print / Save as PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
