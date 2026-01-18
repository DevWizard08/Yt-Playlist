import OpenAI from 'openai';
import dotenv from 'dotenv';
import { withTimeout } from '../utils/timeout';

dotenv.config();

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

// Prevent huge prompts (VERY important)
function safeText(text: string, max = 12000) {
  return text.length > max ? text.slice(0, max) : text;
}

export async function summarizeText(prompt: string): Promise<string> {
  try {
    const res = await withTimeout(
      openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: safeText(prompt) }],
        temperature: 0.3
      }),
      45_000, // ⏱ 45 seconds max
      'OpenAI summarize'
    );

    return res.choices?.[0]?.message?.content ?? '';
  } catch (err: any) {
    console.error('❌ OpenAI summarize failed:', err.message);
    return ''; // IMPORTANT: resolve, don't hang
  }
}

/* ---------- PROMPT BUILDERS (NO CHANGE NEEDED) ---------- */

export function buildChunkPrompt(chunk: string) {
  return `
You are a senior educator.

Summarize the following transcript chunk into learning notes.

Rules:
- Ignore fillers, sponsors, greetings
- Simple language
- Structured output

Format:
1. Core Idea
2. Explanation
3. Example (if any)
4. Why this matters

Transcript:
${safeText(chunk)}
`;
}

export function buildVideoPrompt(chunkSummaries: string[]) {
  return `
Create structured study notes from these summaries.

Tasks:
- Merge overlaps
- Remove repetition
- Organize logically

Format:
- Video Topic
- Key Concepts
- Examples / Intuition
- Final Takeaways

Summaries:
${chunkSummaries.join('\n')}
`;
}

export function buildTimestampPrompt(transcript: any[]) {
  return `
You are analyzing a transcript with timestamps.

Identify the MOST IMPORTANT moments.

Return ONLY valid JSON:
[
  {
    "timestamp_seconds": number,
    "reason": "why important"
  }
]

Transcript:
${JSON.stringify(transcript)}
`;
}
