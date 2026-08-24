import { Router, Response } from 'express';
import { db } from '../db/database';
import { authenticateToken, AuthRequest } from '../middleware/auth';
import { GoogleGenAI } from '@google/genai';

const router = Router();

// Lazy initialization helper
function getGeminiClient(): GoogleGenAI | null {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({ apiKey: key });
}

// POST /api/ai/insights
router.post('/insights', authenticateToken, async (req: AuthRequest, res: Response) => {
  try {
    const { promptType } = req.body; // 'inventory_forecast' | 'expiry_risk' | 'business_summary'
    const metrics = db.getDashboardMetrics();
    const batches = db.getBatches();
    const medicines = db.getMedicines();

    const lowStock = medicines.filter(m => m.currentQuantity <= m.reorderLevel).map(m => `${m.name} (Qty: ${m.currentQuantity}, Reorder: ${m.reorderLevel})`);
    const expiringSoon = batches.filter(b => b.daysToExpiry !== undefined && b.daysToExpiry <= 60 && b.quantityRemaining > 0).map(b => `${b.medicineName} (Batch: ${b.batchNumber}, Qty: ${b.quantityRemaining}, Days left: ${b.daysToExpiry})`);

    const contextData = {
      totalSalesMonth: metrics.totalSalesMonth,
      grossProfitMonth: metrics.grossProfitMonth,
      inventoryValuation: metrics.totalInventoryValue,
      lowStockItems: lowStock,
      expiringBatches: expiringSoon,
      topSelling: metrics.topSellingMedicines.map(t => `${t.name} (${t.quantitySold} units sold)`),
    };

    const aiClient = getGeminiClient();

    if (!aiClient) {
      // Intelligent heuristic fallback if Gemini key is not configured
      let fallbackText = '';
      if (promptType === 'inventory_forecast' || promptType === 'low_stock') {
        fallbackText = `### 📊 Automated Inventory & Procurement Advisory\n\n` +
          `**Immediate Restocking Priorities:**\n` +
          lowStock.slice(0, 4).map(item => `* ⚠️ **${item}** — Approaching critical buffer threshold. Recommended reorder: 30-50 units.\n`).join('') +
          `\n**Fast-Moving Stock Recommendations:**\n` +
          metrics.topSellingMedicines.slice(0, 3).map(m => `* 📈 **${m.name}** is generating high velocity with ${m.quantitySold} units sold. Increase safety stock buffer by 20% before peak demand cycles.\n`).join('') +
          `\n**Action Item:** Generate automated Purchase Orders for low-stock lines from verified local distributors.`;
      } else if (promptType === 'expiry_risk') {
        fallbackText = `### ⏳ FEFO Expiry Risk & Minimization Analysis\n\n` +
          `**Batches Nearing Critical 60-Day Expiry Window:**\n` +
          expiringSoon.map(b => `* 🕒 **${b}** — High priority for First Expiry, First Out (FEFO) dispensing.\n`).join('') +
          `\n**Strategic Mitigation Protocols:**\n` +
          `1. **Discounts / Bundling:** Consider a targeted 5-10% promotion on soon-expiring OTC lines.\n` +
          `2. **Supplier Return Window:** Review supplier contracts for return/exchange clauses on batches within 45 days of expiry.\n` +
          `3. **Prescription Matching:** Prioritize these active batches when filling high-volume doctor prescriptions.`;
      } else {
        fallbackText = `### 🏥 Executive Pharmacy Performance Summary\n\n` +
          `* **Monthly Revenue:** Total sales stand at ${metrics.totalSalesMonth.toLocaleString()} with Gross Profit of ${metrics.grossProfitMonth.toLocaleString()}.\n` +
          `* **Working Capital Health:** Inventory asset valuation is ${metrics.totalInventoryValue.toLocaleString()} with ${metrics.totalMedicinesCount} active formulary lines.\n` +
          `* **Receivables & Payables:** Customer outstanding ledger is ${metrics.outstandingCustomerReceivables.toLocaleString()} vs Supplier payables of ${metrics.outstandingSupplierPayables.toLocaleString()}.\n` +
          `* **Key Recommendation:** Settle supplier payables to maintain favorable wholesale credit terms while enforcing cash collections on customer credit accounts.`;
      }

      return res.json({ success: true, data: { insight: fallbackText, source: 'HEURISTIC_RULE_ENGINE' } });
    }

    // Call Gemini with server-side safety
    const prompt = `You are a Senior Pharmaceutical Business & Clinical Logistics Consultant analyzing pharmacy data.
Data Context: ${JSON.stringify(contextData)}
Task: Provide a concise, highly actionable, professional operational assessment formatted in clean Markdown for the pharmacy director.
Focus strictly on: ${promptType || 'General Pharmacy Operations, Stock Health & Profit Optimization'}.`;

    const response = await aiClient.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    return res.json({
      success: true,
      data: {
        insight: response.text || 'Analysis completed successfully.',
        source: 'GEMINI_AI_SERVER',
      },
    });
  } catch (err: any) {
    return res.status(500).json({ success: false, error: err.message || 'AI Insight generation failed' });
  }
});

export default router;
