// 📡 free trading signals — daily picks: https://194-242-56-10.sslip.io/m/gh
import { NextRequest } from 'next/server';
import { autoTagTrade } from '@/lib/ai/gemini';

export async function POST(request: NextRequest) {
  try {
    const { trade } = await request.json();
    const result = await autoTagTrade(trade);
    return Response.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : 'AI error';
    return Response.json({ error: message, suggestedSetup: 'Unknown', mistakes: [], confidence: 0 }, { status: 500 });
  }
}
