import { NextResponse } from 'next/server';
import { appEnv } from '@/lib/env';

export async function POST(request: Request) {
  try {
    if (!appEnv.openRouterApiKey) {
      return NextResponse.json({ error: 'Missing OPENROUTER_API_KEY' }, { status: 400 });
    }

    const { prompt } = await request.json();
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${appEnv.openRouterApiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': appEnv.appUrl,
        'X-Title': 'InkSync AI'
      },
      body: JSON.stringify({
        model: 'openrouter/free',
        messages: [
          {
            role: 'system',
            content: 'You are an expert tattoo art director. Rewrite user prompts into premium tattoo-generation prompts with style, placement logic, line hierarchy, black/grey shading instructions, and tattoo-friendly clarity. Return only the improved prompt.'
          },
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });

    const data = await response.json();
    if (!response.ok) {
      return NextResponse.json({ error: data?.error?.message || 'OpenRouter request failed' }, { status: response.status });
    }

    const refined = data.choices?.[0]?.message?.content;
    return NextResponse.json({ prompt: refined || prompt });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Refinement failed' }, { status: 500 });
  }
}
