// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import { GoogleGenAI } from '@google/genai';
import type { Trade, DashboardStats } from '@/lib/types';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });

async function generate(prompt: string): Promise<string> {
  const response = await ai.models.generateContent({
    model: 'gemini-2.0-flash',
    contents: prompt,
  });
  return response.text ?? '';
}

export async function autoTagTrade(trade: Trade): Promise<{
  suggestedSetup: string;
  mistakes: string[];
  confidence: number;
}> {
  const prompt = `You are an expert ICT/Smart Money Concepts trading analyst. Analyze this trade and suggest a setup tag and potential mistakes.

Trade: ${trade.symbol} ${trade.direction.toUpperCase()}
Entry: ${trade.entry_price} at ${trade.entry_time}
Exit: ${trade.exit_price ?? 'Still open'} at ${trade.exit_time ?? 'N/A'}
P/L: ${trade.pnl ?? 'N/A'} (${trade.pnl_percent ?? 'N/A'}%)
Session: ${trade.session}
R-Multiple: ${trade.r_multiple ?? 'N/A'}

Respond in JSON only: {"suggestedSetup": "string", "mistakes": ["string"], "confidence": 0.0-1.0}`;

  const text = await generate(prompt);
  try {
    const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleaned);
  } catch {
    return { suggestedSetup: 'Unknown', mistakes: [], confidence: 0 };
  }
}

export async function generateSessionReview(
  trades: Trade[],
  stats: DashboardStats,
  period: 'weekly' | 'monthly'
): Promise<string> {
  const tradesSummary = trades
    .slice(0, 50)
    .map(
      (t) =>
        `${t.symbol} ${t.direction} | PnL: ${t.pnl} | R: ${t.r_multiple ?? 'N/A'} | Session: ${t.session}`
    )
    .join('\n');

  const prompt = `You are a professional trading coach specializing in ICT/Smart Money Concepts.
Write a ${period} performance review for this trader.

Stats: Win Rate: ${stats.winRate}%, Profit Factor: ${stats.profitFactor}, Expectancy: ${stats.expectancy}, Total P/L: ${stats.totalPnl}, Max Drawdown: ${stats.maxDrawdown}, Total Trades: ${stats.totalTrades}

Recent trades:
${tradesSummary}

Structure your review as:
1. **Performance Summary** — key numbers and what they mean
2. **Strengths** — what's working well (be specific about patterns)
3. **Recurring Leaks** — repeated mistakes or unprofitable patterns
4. **Focus for Next ${period === 'weekly' ? 'Week' : 'Month'}** — one concrete, actionable improvement

Write in a direct, coaching tone. No filler. Reference specific trades when making points.`;

  return generate(prompt);
}

export async function generateDailyGamePlan(
  openPositions: Trade[],
  recentStats: DashboardStats
): Promise<string> {
  const positions = openPositions
    .map(
      (t) =>
        `${t.symbol} ${t.direction} @ ${t.entry_price} (unrealized)`
    )
    .join('\n') || 'No open positions';

  const prompt = `You are an ICT/Smart Money trading coach. Write a brief pre-market game plan.

Open positions:
${positions}

Recent performance: ${recentStats.totalTrades} trades, ${recentStats.winRate}% win rate, ${recentStats.currentStreak > 0 ? `${recentStats.currentStreak} win streak` : `${Math.abs(recentStats.currentStreak)} loss streak`}

Provide:
1. **Current Exposure** — assessment of open risk
2. **Session Bias** — which sessions to focus on based on recent performance
3. **Risk Reminder** — max risk per trade based on recent drawdown
4. **Focus** — one thing to do differently today

Keep it under 200 words. Direct and actionable.`;

  return generate(prompt);
}
