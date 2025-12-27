import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
import { MemoryInsight } from '../types';

export class InvoiceMemoryDB {
  private db: any;

  constructor(dbPath: string) {
    this.initDB(dbPath);
  }

  async initDB(dbPath: string) {
    this.db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    });

    await this.db.exec(`
      CREATE TABLE IF NOT EXISTS memories (
        id TEXT PRIMARY KEY,
        type TEXT,
        vendor TEXT,
        pattern TEXT,
        correction TEXT,
        confidence REAL,
        usageCount INTEGER DEFAULT 0,
        lastUsed TEXT,
        createdAt TEXT
      );
      
      CREATE INDEX IF NOT EXISTS idx_vendor_pattern ON memories(vendor, pattern);
    `);
  }

  async storeMemory(insight: Omit<MemoryInsight, 'id'>): Promise<string> {
    const id = mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)};
    const stmt = await this.db.prepare(`
      INSERT OR REPLACE INTO memories 
      (id, type, vendor, pattern, correction, confidence, usageCount, lastUsed, createdAt)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    await stmt.run(
      id,
      insight.type,
      insight.vendor,
      insight.pattern,
      insight.correction,
      insight.confidence,
      insight.usageCount,
      new Date().toISOString(),
      new Date().toISOString()
    );
    return id;
  }

  async getRelevantMemories(vendor: string, patterns: string[]): Promise<MemoryInsight[]> {
    const placeholders = patterns.map(() => '?').join(',');
    const result: MemoryInsight[] = await this.db.all(
      `SELECT * FROM memories 
       WHERE vendor = ? AND pattern IN (${placeholders})
       ORDER BY usageCount DESC, confidence DESC
       LIMIT 5`,
      [vendor, ...patterns]
    );
    return result;
  }

  async updateMemoryUsage(id: string, confidenceDelta: number = 0.05) {
    await this.db.run(
      `UPDATE memories SET 
       usageCount = usageCount + 1,
       lastUsed = ?,
       confidence = MAX(0.0, MIN(1.0, confidence + ?))
       WHERE id = ?`,
      [new Date().toISOString(), confidenceDelta, id]
    );
  }

  async decayMemories() {
    await this.db.run(
      `UPDATE memories SET 
       confidence = confidence * 0.99 
       WHERE lastUsed < datetime('now', '-30 days')`
    );
  }
}