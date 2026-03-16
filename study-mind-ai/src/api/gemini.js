import { GoogleGenerativeAI } from '@google/generative-ai';

const geminiKey = import.meta.env.VITE_GEMINI_API_KEY;
const groqKey = import.meta.env.VITE_GROQ_API_KEY;

let genAI = null;
if (geminiKey && !geminiKey.includes('your_')) {
  genAI = new GoogleGenerativeAI(geminiKey);
}

const checkAuth = () => {
  if (!geminiKey && !groqKey) {
    throw new Error('No AI API key configured. Please set VITE_GEMINI_API_KEY or VITE_GROQ_API_KEY in .env.local');
  }
};

// ─── Gemini ──────────────────────────────────────────────────────────────────
const tryGemini = async (systemPrompt, messages, requireJson) => {
  if (!genAI) return null;
  console.log('[AI] Trying Gemini (gemini-2.0-flash)...');
  const modelOpts = { model: 'gemini-2.0-flash' };
  if (systemPrompt) modelOpts.systemInstruction = systemPrompt;
  if (requireJson) modelOpts.generationConfig = { responseMimeType: 'application/json' };

  const model = genAI.getGenerativeModel(modelOpts);
  const formatted = messages.map(m => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.content }],
  }));
  const chat = model.startChat({ history: formatted.slice(0, -1) });
  const result = await chat.sendMessage(formatted[formatted.length - 1].parts[0].text);
  console.log('[AI] Gemini OK');
  return result.response.text();
};

// ─── Groq ────────────────────────────────────────────────────────────────────
// Groq supports CORS and works directly from the browser — no proxy needed.
const tryGroq = async (systemPrompt, messages, requireJson) => {
  if (!groqKey || groqKey.includes('your_')) return null;
  console.log('[AI] Trying Groq (llama-3.3-70b-versatile)...');

  const groqMessages = [];
  if (systemPrompt) groqMessages.push({ role: 'system', content: systemPrompt });
  for (const m of messages) {
    groqMessages.push({ role: m.role === 'user' ? 'user' : 'assistant', content: m.content });
  }

  let body = {
    model: 'llama-3.3-70b-versatile',
    messages: groqMessages,
    max_tokens: 4096,
    temperature: 0.7,
  };
  if (requireJson) {
    body.response_format = { type: 'json_object' };
  }

  const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${groqKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 429) throw new Error('Groq rate limit reached. Please wait a moment.');
    throw new Error(err.error?.message || `Groq API error (HTTP ${res.status})`);
  }

  const data = await res.json();
  const text = data.choices?.[0]?.message?.content || '';
  console.log('[AI] Groq OK');
  return text;
};

// ─── Main fallback chain ─────────────────────────────────────────────────────
const executeWithFallback = async (systemPrompt, messages, requireJson = false) => {
  checkAuth();

  // 1. Try Gemini
  try {
    const result = await tryGemini(systemPrompt, messages, requireJson);
    if (result !== null) return result;
  } catch (e) {
    const isQuotaError =
      e?.status === 429 ||
      (e?.message && (e.message.includes('429') || e.message.toLowerCase().includes('quota') || e.message.toLowerCase().includes('resource exhausted')));
    if (isQuotaError) {
      console.warn('[AI] Gemini quota/billing error (429). Tip: link a billing account in Google Cloud console even on free tier — without it, quota is set to 0. Falling back to Groq...');
    } else {
      console.warn('[AI] Gemini error:', e?.message || e, '— falling back to Groq...');
    }
  }

  // 2. Try Groq
  try {
    const result = await tryGroq(systemPrompt, messages, requireJson);
    if (result !== null) return result;
  } catch (e) {
    console.warn('[AI] Groq error:', e?.message || e);
    throw e;
  }

  throw new Error(
    'All AI providers failed or are unconfigured. Check your API keys in .env.local and make sure your Gemini billing account is linked at console.cloud.google.com.'
  );
};

// ─── Feature functions ───────────────────────────────────────────────────────

// 1. Slide Creator
export const generateSlides = async (topic, count, tone, referenceText = '') => {
  const refSection = referenceText
    ? `\n\n    REFERENCE MATERIAL (use this to inform your slide content):\n    """\n    ${referenceText.substring(0, 3000)}\n    """`
    : '';

  const prompt = `
    You are a world-class presentation designer inspired by Pitch.com. Create a visually stunning, information-rich presentation with exactly ${count} slides.
    Topic: "${topic}"
    Tone: "${tone}"${refSection}

    Return ONLY a single valid JSON object. No markdown fences.

    SLIDE TYPES available — mix them thoughtfully:
    - "cover": Opening title slide with dramatic imagery
    - "bullets": Classic content slide with structured bullet points
    - "split": Half image + half text layout (great for storytelling)
    - "stat": Large metrics/statistics showcase (2-3 numbers)
    - "quote": Impactful full-slide pull quote

    The JSON MUST follow this exact schema:
    {
      "theme": {
        "primary": "A vivid hex accent color matching the topic (e.g. #E94560, #00D4FF, #FF6B35)",
        "dark": "A deep dark hex for backgrounds (e.g. #0D0D1A, #0A1628, #1A0A2E)",
        "light": "A near-white hex for text on dark (e.g. #F5F5F5 or #FFFFFF)",
        "imageKeyword": "A 1-3 word Unsplash search keyword matching the topic (e.g. 'artificial intelligence', 'climate ocean', 'neuroscience')"
      },
      "slides": [
        {
          "type": "cover",
          "title": "Bold, impactful main title (max 8 words)",
          "subtitle": "A concise compelling subtitle (max 12 words)",
          "tag": "SHORT CATEGORY LABEL (2-4 words, uppercase)",
          "imageKeyword": "Specific unsplash keyword for cover photo"
        },
        {
          "type": "bullets",
          "title": "Slide Title",
          "accent": "One short bold accent phrase (3-5 words)",
          "bullets": [
            "Specific, data-driven bullet point with real insight",
            "Another key point supported by evidence or reasoning",
            "A third distinct insight (3-5 bullets total)"
          ]
        },
        {
          "type": "split",
          "title": "Visual Storytelling Slide",
          "body": "2-3 sentences of compelling narrative text that works beautifully next to an image.",
          "imageKeyword": "specific unsplash keyword for this slide's photo",
          "imageCaption": "Short image caption (optional)"
        },
        {
          "type": "stat",
          "title": "Impact in Numbers",
          "stats": [
            { "value": "87%", "label": "Adoption Rate", "detail": "Short supporting fact" },
            { "value": "2.4×", "label": "Faster Results", "detail": "Short supporting fact" },
            { "value": "$1.2T", "label": "Market Size", "detail": "Short supporting fact" }
          ]
        },
        {
          "type": "quote",
          "quote": "A powerful, thought-provoking quote relevant to the topic.",
          "attribution": "— Name, Title / Source",
          "context": "One sentence explaining why this quote matters here."
        }
      ]
    }

    STRICT DISTRIBUTION RULES:
    - Slide 1: ALWAYS "cover"
    - For ${count} slides total, use this approximate breakdown:
      * "bullets" for ~70% of content slides (the main workhorse — every key topic gets one)
      * Include AT MOST 1 "stat" slide (or 0 if the topic has no meaningful numbers)
      * Include AT MOST 1 "quote" slide (only if a genuinely famous/relevant quote exists)
      * Include AT MOST 2 "split" slides (only for visual storytelling moments)
    - DO NOT mechanically cycle through types — order them based on logical flow of the topic
    - For a ${count}-slide deck, ${count - 3} or more slides should be type "bullets"
    - Each "bullets" slide MUST have a DIFFERENT, specific title and 3–5 substantive bullet points that don't repeat content from other slides
    - Every piece of text: specific, informative, non-generic — NO filler
    - Choose a color palette: vivid primary accent + deep dark background — premium and on-brand
    - Output valid JSON only, no markdown
  `;

  const text = await executeWithFallback(
    'You are a world-class presentation designer. You output valid JSON only, no markdown.',
    [{ role: 'user', content: prompt }],
    true
  );

  try {
    const clean = text.replace(/^```(?:json)?/m, '').replace(/```$/m, '').trim();
    return JSON.parse(clean);
  } catch {
    console.error('Failed to parse AI JSON response:', text);
    throw new Error('AI returned invalid JSON. Please try again.');
  }
};


// 2. Study Chat
export const chatWithAssistant = async (history, message) => {
  const formatted = history.map(m => ({
    role: m.sender === 'user' ? 'user' : 'assistant',
    content: m.text,
  }));
  formatted.push({ role: 'user', content: message });
  return await executeWithFallback('You are StudyMind AI, an expert academic tutor.', formatted, false);
};

// 3. Paper Writer
export const generatePaper = async (topic, type, level, wordCount, citationStyle) => {
  const prompt = `
    You are an expert academic writer. Write a comprehensive draft.
    Topic: "${topic}" | Type: "${type}" | Level: "${level}" | Words: ~${wordCount} | Citations: "${citationStyle}"
    Write in standard Markdown with ## headings. End with a "## References" section of 3-5 mock scholarly references in ${citationStyle} style.
  `;
  return await executeWithFallback(null, [{ role: 'user', content: prompt }], false);
};

// 4. Assignment Helper
export const solveAssignment = async (question, type, subject) => {
  const prompt = `
    You are an expert tutor in ${subject}. Solve this ${type} question: "${question}"
    Return ONLY a JSON object: { "answer": "...", "explanation": ["step1","step2","step3"], "concept": "1-3 words" }
  `;
  const text = await executeWithFallback('You reply in JSON format only.', [{ role: 'user', content: prompt }], true);
  try {
    const clean = text.replace(/^```(?:json)?/m, '').replace(/```$/m, '').trim();
    return JSON.parse(clean);
  } catch {
    throw new Error('AI returned invalid JSON. Please try again.');
  }
};

// 5. Document Enhancer
export const enhanceDocument = async (text, enhancement) => {
  let prompt = '';
  if (enhancement === 'Summarize') prompt = `Summarize this text, extracting main points:\n\n${text}`;
  else if (enhancement === 'Simplify') prompt = `Rewrite this text simply for a general audience:\n\n${text}`;
  else if (enhancement === 'Translate') prompt = `Translate to English (or improve grammar if already English):\n\n${text}`;
  else return text;
  return await executeWithFallback(null, [{ role: 'user', content: prompt }], false);
};
