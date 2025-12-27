export interface RawInvoice {
  invoiceNumber: string;
  vendorName: string;
  date: string;
  rawText: string;
  extracted: {
    total?: number;
    items?: Array<{description: string; quantity?: number; price?: number}>;
    tax?: number;
    serviceDate?: string;
  };
  poMatch?: string;
}

export interface MemoryInsight {
  id: string;
  type: 'vendor' | 'correction' | 'resolution';
  vendor: string;
  pattern: string;
  correction: string;
  confidence: number;
  usageCount: number;
  lastUsed: string;
  createdAt: string;
}

export interface ProcessingResult {
  normalizedInvoice: Record<string, any>;
  proposedCorrections: string[];
  requiresHumanReview: boolean;
  reasoning: string;
  confidenceScore: number;
  memoryUpdates: string[];
  auditTrail: Array<{
    step: 'recall' | 'apply' | 'decide' | 'learn';
    timestamp: string;
    details: string;
  }>;
}

export interface HumanCorrection {
  invoiceId: string;
  corrections: Record<string, any>;
  approved: boolean;
  notes?: string;
}