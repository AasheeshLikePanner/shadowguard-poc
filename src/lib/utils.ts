export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export function calculateCost(tokens: number, provider: string): number {
  const rates: Record<string, number> = {
    'ChatGPT/OpenAI': 0.01,
    'Gemini/Google': 0.005,
    'Anthropic/Claude': 0.008,
    'default': 0.005
  };
  return (tokens / 1000) * (rates[provider] || rates['default']);
}

export function parseAIPayload(raw: string): string {
  if (!raw) return "No data";
  
  try {
    // 1. URL Decode
    let decoded = decodeURIComponent(raw.replace(/\+/g, ' '));
    
    // 2. Handle Gemini f.req specifically
    if (decoded.includes('f.req=')) {
      const jsonStr = decoded.split('f.req=')[1]?.split('&')[0];
      if (jsonStr) {
        const parsed = JSON.parse(jsonStr);
        if (Array.isArray(parsed) && typeof parsed[1] === 'string') {
          const innerArray = JSON.parse(parsed[1]);
          if (Array.isArray(innerArray) && Array.isArray(innerArray[0])) {
            const prompt = innerArray[0][0];
            if (typeof prompt === 'string') return prompt;
          }
        }
      }
    }

    // 3. Handle ChatGPT/Standard JSON
    if (decoded.includes('{')) {
      const jsonStart = decoded.indexOf('{');
      const jsonStr = decoded.substring(jsonStart);
      const json = JSON.parse(jsonStr);
      
      // ChatGPT messages check
      if (json.messages && Array.isArray(json.messages)) {
        const lastMsg = json.messages[json.messages.length - 1];
        const content = lastMsg?.content;
        if (typeof content === 'string') return content;
        if (typeof content === 'object') {
          // Handle object content { parts: [...] }
          if (content.parts && Array.isArray(content.parts)) return content.parts.join(' ');
          return JSON.stringify(content);
        }
      }
      if (json.prompt) return typeof json.prompt === 'string' ? json.prompt : JSON.stringify(json.prompt);
    }

    // 4. Fallback for mixed garbage
    const cleaned = decoded.replace(/[\"[\]]/g, ' ').trim();
    return cleaned.substring(0, 300) || "Binary data";
  } catch (e) {
    // Return string even on error to prevent React crash #31
    return String(raw).substring(0, 100);
  }
}