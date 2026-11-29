import { NextResponse } from 'next/server';
import OpenAI from 'openai';

// initialize clients
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const groq = new OpenAI({ 
  apiKey: process.env.GROQ_API_KEY, 
  baseURL: 'https://api.groq.com/openai/v1' 
});

// OpenRouter uses the OpenAI format, so we can just point the baseURL to them
const openrouter = new OpenAI({ 
  apiKey: process.env.OPENROUTER_API_KEY, 
  baseURL: 'https://openrouter.ai/api/v1' 
});

const SYSTEM_PROMPT = "You are Riami, an autonomous AI sales supervisor. Your job is to analyze the user's objective and break it down into 3 actionable steps for your workforce. Keep it brief, professional, and formatted as a numbered list.";

export async function POST(req: Request) {
  try {
    const { objective } = await req.json();

    if (!objective) {
      return NextResponse.json({ error: 'Objective is required' }, { status: 400 });
    }

    // 1. TRY OPENAI (GPT-4o mini)
    try {
      const response = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: objective }
        ],
        temperature: 0.7,
      });
      return NextResponse.json({ success: true, provider: 'OpenAI', plan: response.choices[0].message.content });
    } catch (openaiError) {
      console.warn("OpenAI failed, falling back to Groq...", openaiError);
    }

    // 2. TRY GROQ (Llama 3)
    try {
      const response = await groq.chat.completions.create({
        model: "llama3-70b-8192",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: objective }
        ],
        temperature: 0.7,
      });
      return NextResponse.json({ success: true, provider: 'Groq', plan: response.choices[0].message.content });
    } catch (groqError) {
      console.warn("Groq failed, falling back to OpenRouter (Claude)...", groqError);
    }

    // 3. TRY OPENROUTER (Claude 3.5 Sonnet)
    try {
      const response = await openrouter.chat.completions.create({
        model: "anthropic/claude-3.5-sonnet",
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: objective }
        ],
        temperature: 0.7,
      });
      return NextResponse.json({ success: true, provider: 'OpenRouter (Claude)', plan: response.choices[0].message.content });
    } catch (openrouterError) {
      console.warn("OpenRouter failed too.", openrouterError);
    }

    // IF ALL FAIL
    return NextResponse.json({ 
      success: false, 
      error: "All AI providers failed. Check API keys and billing." 
    }, { status: 500 });

  } catch (error: any) {
    console.error('Server Error:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
