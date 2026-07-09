const axios = require('axios');

const LLM_TIMEOUT = 15000; // 15 seconds

/**
 * Call Groq API to compute compatibility score.
 */
async function callGroq(prompt) {
  const apiKey = process.env.GROQ_API_KEY;
  const model = process.env.GROQ_MODEL || 'llama-3.3-70b-versatile';

  if (!apiKey) throw new Error('GROQ_API_KEY not configured');

  const response = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model,
      messages: [
        {
          role: 'system',
          content: 'You are a compatibility scoring engine. Return only valid JSON with no markdown formatting.',
        },
        { role: 'user', content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 300,
      response_format: { type: 'json_object' },
    },
    {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      timeout: LLM_TIMEOUT,
    }
  );

  const content = response.data.choices[0].message.content;
  return JSON.parse(content);
}

/**
 * Call Google Gemini API to compute compatibility score.
 */
async function callGemini(prompt) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const response = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      contents: [
        {
          parts: [
            {
              text: `You are a compatibility scoring engine. Return only valid JSON with no markdown formatting.\n\n${prompt}`,
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        maxOutputTokens: 300,
        responseMimeType: 'application/json',
      },
    },
    {
      headers: { 'Content-Type': 'application/json' },
      timeout: LLM_TIMEOUT,
    }
  );

  const content = response.data.candidates[0].content.parts[0].text;
  return JSON.parse(content);
}

/**
 * Call the configured LLM provider.
 * @param {string} prompt
 * @returns {Promise<{score: number, explanation: string}>}
 */
async function callLLM(prompt) {
  const provider = (process.env.LLM_PROVIDER || 'groq').toLowerCase();

  if (provider === 'gemini') {
    return await callGemini(prompt);
  }
  return await callGroq(prompt);
}

module.exports = { callLLM };
