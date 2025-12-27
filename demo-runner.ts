import { InvoiceProcessor } from './src/processor';
import { InvoiceMemoryDB } from './src/storage';
import { readFileSync } from 'fs';

interface DemoInvoice {
  id: string;
  data: any;
}

async function runDemo() {
  const db = new InvoiceMemoryDB('./db/invoice-memory.db');
  const processor = new InvoiceProcessor(db);

  // Sample invoices demonstrating learning
  const invoices: DemoInvoice[] = [
    {
      id: 'INV-A-001',
      data: {
        invoiceNumber: 'A001',
        vendorName: 'Supplier GmbH',
        rawText: 'Leistungsdatum: 15.12.2025 ... Total: 1190€',
        extracted: { total: 1190 }
      }
    },
    {
      id: 'INV-A-002',
      data: {
        invoiceNumber: 'A002',
        vendorName: 'Supplier GmbH',
        rawText: 'Leistungsdatum: 20.12.2025 ... Total: 2380€',
        extracted: { total: 2380 }
      }
    }
  ];

  console.log('=== Invoice Memory System Demo ===
');

  // First invoice - no memory, requires review
  console.log('Processing INV-A-001 (First run - no memory):');
  let result1 = await processor.process(invoices[0].data);
  console.log(JSON.stringify(result1, null, 2));
  console.log('
' + '='.repeat(60) + '
');

  // Simulate human correction and learning
  console.log('Simulating human correction...');
  await processor.learnFromCorrection(invoices[0].data, {
    invoiceId: 'INV-A-001',
    corrections: { serviceDate: '15.12.2025' },
    approved: true
  });

  // Second invoice - uses learned memory
  console.log('Processing INV-A-002 (After learning):');
  let result2 = await processor.process(invoices[1].data);
  console.log(JSON.stringify(result2, null, 2));
}

runDemo().catch(console.error);