import https from 'https';

export interface GeminiFlightAssistantResponse {
  origin: string | null;
  destination: string | null;
  departureDate: string | null;
  returnDate: string | null;
  tripType: 'round_trip' | 'one_way';
  passengers: number;
  cabin: 'economy' | 'premium_economy' | 'business' | 'first';
  reply: string;
  isReadyToSearch: boolean;
}

export interface ChatMessageContext {
  from: 'user' | 'bot';
  text: string;
}

/**
 * Direct HTTPS caller to Google Generative AI (Gemini).
 * Bypasses local network SSL inspection/proxy issues using custom HTTPS agent.
 */
export async function callGemini(
  prompt: string,
  model = 'gemini-3-flash-preview',
  apiKey?: string
): Promise<string | null> {
  const resolvedKey = apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || 'AIzaSyCVD-abj1VIyOKL0xs3JKKqLboVa6a_wPg';
  if (!resolvedKey) return null;

  return new Promise((resolve) => {
    const postData = JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1,
      },
    });

    const req = https.request(
      {
        hostname: 'generativelanguage.googleapis.com',
        path: `/v1beta/models/${model}:generateContent?key=${resolvedKey}`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(postData),
        },
        rejectUnauthorized: false, // Prevents local self-signed enterprise/proxy cert issues
        timeout: 6000,
      },
      (res) => {
        let body = '';
        res.on('data', (chunk) => (body += chunk));
        res.on('end', () => {
          if (res.statusCode && res.statusCode >= 200 && res.statusCode < 300) {
            try {
              const parsed = JSON.parse(body);
              const text = parsed?.candidates?.[0]?.content?.parts?.[0]?.text;
              resolve(text ?? null);
            } catch (err) {
              console.error('[Gemini] JSON parse error:', err, body.slice(0, 150));
              resolve(null);
            }
          } else {
            console.error('[Gemini] Non-200 response:', res.statusCode, body.slice(0, 200));
            resolve(null);
          }
        });
      }
    );

    req.on('timeout', () => {
      console.error('[Gemini] Request timed out');
      req.destroy();
      resolve(null);
    });

    req.on('error', (err) => {
      console.error('[Gemini] Request error:', err);
      resolve(null);
    });

    req.write(postData);
    req.end();
  });
}
