import { MemoryInsight, RawInvoice, ProcessingResult } from '../types';
import { InvoiceMemoryDB } from '../storage';

export class VendorMemory {
  constructor(private db: InvoiceMemoryDB) {}

  async recall(invoice: RawInvoice): Promise<MemoryInsight[]> {
    const patterns = [
      invoice.rawText.toLowerCase().includes('leistungsdatum') ? 'leistungsdatum' : '',
      invoice.rawText.toLowerCase().includes('mwst. inkl.') ? 'mwst_inkl' : '',
      invoice.rawText.toLowerCase().includes('prices incl. vat') ? 'vat_incl' : '',
      invoice.vendorName.toLowerCase().includes('gmbh') ? 'gmbh_vendor' : ''
    ].filter(Boolean);

    return await this.db.getRelevantMemories(invoice.vendorName, patterns);
  }

  async applyMemories(invoice: RawInvoice, memories: MemoryInsight[]): Promise<ProcessingResult> {
    const corrections: string[] = [];
    const normalized = { ...invoice.extracted };
    
    for (const memory of memories.filter(m => m.confidence > 0.6)) {
      if (memory.pattern === 'leistungsdatum') {
        const leistungsdatum = invoice.rawText.match(/Leistungsdatum[:s]*(d{1,2}.d{1,2}.d{4})/i);
        if (leistungsdatum) {
          normalized.serviceDate = leistungsdatum[1];
          corrections.push(Mapped Leistungsdatum "${leistungsdatum[1]}" to serviceDate [confidence: ${memory.confidence.toFixed(2)}]);
          await this.db.updateMemoryUsage(memory.id);
        }
      }
      
      if (memory.pattern === 'mwst_inkl' || memory.pattern === 'vat_incl') {
        if (normalized.total && !normalized.tax) {
          normalized.tax = normalized.total * 0.07; // German VAT approximation
          corrections.push(Computed tax from VAT-inclusive total [confidence: ${memory.confidence.toFixed(2)}]);
          await this.db.updateMemoryUsage(memory.id);
        }
      }
    }

    return {
      normalizedInvoice: normalized,
      proposedCorrections: corrections,
      requiresHumanReview: memories.length === 0 || memories.every(m => m.confidence < 0.8),
      reasoning: Applied ${memories.length} vendor memories for ${invoice.vendorName},
      confidenceScore: memories.reduce((sum, m) => sum + m.confidence, 0) / Math.max(1, memories.length),
      memoryUpdates: [],
      auditTrail: [{ step: 'recall', timestamp: new Date().toISOString(), details: ${memories.length} memories found }]
    };
  }
}