const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY;
const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// 1. सुपरफास्ट GROQ API कॉलर (Meta Llama 3.3 70B / Llama 3.1)
async function askGroq(prompt, signal) {
  if (!GROQ_API_KEY) return null;

  const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    signal,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.2,
      max_tokens: 600
    })
  });

  const data = await response.json();
  if (data.error) {
    throw new Error(data.error.message || "Groq API error");
  }

  return data?.choices?.[0]?.message?.content?.trim() || "";
}

// 2. GEMINI API कॉलर (Backup Engine)
async function askGemini(prompt, signal) {
  if (!GEMINI_API_KEY) {
    throw new Error("No AI Key configured. Add VITE_GROQ_API_KEY or VITE_GEMINI_API_KEY in .env");
  }

  const model = "gemini-3.8-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${GEMINI_API_KEY}`;
  
  const response = await fetch(url, {
    method: 'POST',
    signal,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        maxOutputTokens: 600,
      }
    })
  });

  const data = await response.json();
  if (data.error) {
    throw new Error(data.error.message || "Gemini server busy");
  }

  return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
}

// मास्टर AI कॉलर: पहले Groq (सुपरफास्ट), फिर Gemini
async function askAI(prompt, signal) {
  // अगर Groq Key है तो पहले Groq चलाओ (0.5s रिस्पॉन्स)
  if (GROQ_API_KEY) {
    try {
      const groqRes = await askGroq(prompt, signal);
      if (groqRes) return groqRes;
    } catch (err) {
      if (err.name === 'AbortError') throw err;
      console.warn("Groq failed, falling back to Gemini:", err.message);
    }
  }

  // बैकअप: Gemini
  return await askGemini(prompt, signal);
}

// 1. Hybrid Smart Labels
export async function getAILabels(title, content, existingLabels = [], signal) {
  const noteText = `Title: ${title || 'Untitled'}\nContent: ${content || ''}`;
  const existingList = existingLabels.length > 0 ? existingLabels.join(', ') : 'None';

  const prompt = `You are a smart organizational AI for a note-taking app. Read this note and choose or generate 1 to 3 concise category labels.
User's Currently Available Labels: [${existingList}]

Strict Rules:
1. Prioritize choosing from the User's Currently Available Labels if any match the note's topic.
2. Only create a brand new label if NONE of the existing labels are relevant. Keep new labels short (1 or 2 words, title case).
3. Output ONLY a valid raw JSON array of strings, e.g. ["Work", "Urgent"]. Do not include markdown ticks, code blocks, or explanations.

Note:
${noteText}`;

  const raw = await askAI(prompt, signal);
  try {
    const cleaned = raw.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// 2. AI Summarizer
export async function getAISummary(title, content, signal) {
  const noteText = `Title: ${title || 'Untitled'}\nContent: ${content || ''}`;
  const prompt = `Summarize this note into 2-3 concise, clear bullet points. Keep it professional and direct:\n\n${noteText}`;
  return await askAI(prompt, signal);
}

// 3. AI Grammar & Polish
export async function getAIPolishedText(content, signal) {
  const prompt = `Proofread, correct grammar/spelling, and improve the flow of this note content while preserving its original meaning. Return ONLY the polished text:\n\n${content}`;
  return await askAI(prompt, signal);
}