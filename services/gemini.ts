import { GEMINI_API_KEY } from '../gemini.config';
import { Disorder, RiskLevel } from '../types';

const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
  }>;
}

const callGemini = async (prompt: string): Promise<string> => {
  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 300,
      },
    }),
  });

  if (!response.ok) {
    throw new Error('Gemini API call failed');
  }

  const data: GeminiResponse = await response.json();
  return data.candidates[0]?.content?.parts[0]?.text || '';
};

export const explainResult = async (
  disorder: Disorder,
  riskLevel: RiskLevel,
  details: Record<string, any>
): Promise<string> => {
  const disorderNames: Record<Disorder, string> = {
    dysgraphia: 'Dysgraphia (handwriting difficulty)',
    dyslexia: 'Dyslexia (reading/spelling difficulty)',
    asd: 'Autism Spectrum Disorder',
    adhd: 'ADHD (Attention and focus challenges)',
  };

  const prompt = `You are a compassionate child psychologist speaking to a parent. Based on a screening test for ${disorderNames[disorder]}, the child received a risk level of "${riskLevel}". 

Key test details:
${JSON.stringify(details, null, 2)}

Write 2-3 short, warm, encouraging sentences explaining what this means in simple language that a parent can understand. 
Rules:
- NO medical jargon
- Be supportive and hopeful
- Mention that this is a screening (not a diagnosis)  
- End with one encouraging note
- Max 80 words total`;

  try {
    return await callGemini(prompt);
  } catch {
    // Fallback explanation if API call fails
    if (riskLevel === 'Low') {
      return `Great news! Your child's screening shows low indicators for ${disorderNames[disorder]}. Every child develops at their own pace, and your child is doing wonderfully. Continue with regular activities and learning — you're doing a fantastic job! 💙`;
    } else if (riskLevel === 'Medium') {
      return `Your child's screening shows some areas that may benefit from a bit of extra attention and practice. This is very common and many children respond beautifully to simple exercises and support. Think of this as a helpful starting point — small steps lead to big improvements! 🌟`;
    } else {
      return `Your child's screening suggests they may benefit from some additional support in this area. Remember, this is a screening tool, not a diagnosis. With consistent love, practice, and the right exercises, children make remarkable progress every single day. You're already taking the best first step by being here! ❤️`;
    }
  }
};

export const transcribeAudio = async (base64Audio: string): Promise<string> => {
  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            {
              text: 'Transcribe the following audio recording exactly as spoken. Only return the transcribed text, nothing else.',
            },
            {
              inlineData: {
                mimeType: 'audio/mp4', // Usually .m4a works as audio/mp4 for Gemini
                data: base64Audio,
              },
            },
          ],
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API Error:', errorText);
    throw new Error(`Transcription failed: ${response.status} ${response.statusText}`);
  }

  const data: GeminiResponse = await response.json();
  return data.candidates[0]?.content?.parts[0]?.text || '';
};
