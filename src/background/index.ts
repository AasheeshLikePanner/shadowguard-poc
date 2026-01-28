interface LogEntry {
  id: string;
  url: string;
  payload: string;
  timestamp: number;
  piiDetected: boolean;
  provider: string;
}

const PII_PATTERNS = {
  email: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g,
  openai: /\bsk-[a-zA-Z0-9]{32,}\b/g,
  anthropic: /\bsk-ant-[a-zA-Z0-9\-]{24,}\b/g,
  awsAccessKey: /\bAKIA[0-9A-Z]{16}\b/g,
  googleCloud: /\bAIza[0-9A-Za-z\-_]{35}\b/g,
  stripe: /\bsk_live_[0-9a-zA-Z]{24}\b/g,
  github: /\bghp_[0-9a-zA-Z]{36}\b/g,
  ssn: /\b\d{3}-\d{2}-\d{4}\b/g
};

// Simplified parser for background use to focus only on human text
function extractHumanText(raw: string): string {
  try {
    let decoded = decodeURIComponent(raw.replace(/\+/g, ' '));
    if (decoded.includes('f.req=')) {
      const match = decoded.match(/\["(.*?)",0,null/);
      if (match && match[1]) return match[1];
    }
    if (decoded.includes('{')) {
      const jsonStart = decoded.indexOf('{');
      const json = JSON.parse(decoded.substring(jsonStart));
      if (json.messages) return JSON.stringify(json.messages);
      if (json.prompt) return typeof json.prompt === 'string' ? json.prompt : JSON.stringify(json.prompt);
    }
    return decoded;
  } catch (e) {
    return raw;
  }
}

function scanForPII(rawPayload: string): boolean {
  // CRITICAL FIX: Only scan the human-readable text part
  // Scanning the raw payload causes false positives due to Google's internal IDs/tokens
  const textToScan = extractHumanText(rawPayload);
  
  if (textToScan.length < 5) return false;

  for (const [name, pattern] of Object.entries(PII_PATTERNS)) {
    const matches = textToScan.match(pattern);
    if (matches && matches.length > 0) {
      console.log(`Oximy: PII Detected in human text (${name})`);
      return true;
    }
  }
  return false;
}

function getProvider(url: string): string {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('openai') || lowerUrl.includes('chatgpt')) return 'ChatGPT/OpenAI';
  if (lowerUrl.includes('gemini') || lowerUrl.includes('google.com')) return 'Gemini/Google';
  if (lowerUrl.includes('anthropic') || lowerUrl.includes('claude')) return 'Anthropic/Claude';
  if (lowerUrl.includes('groq')) return 'Groq';
  if (lowerUrl.includes('perplexity')) return 'Perplexity';
  return 'AI Provider';
}

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type === 'SHADOW_AI_REQUEST') {
    const { url, payload, timestamp } = message;
    
    let payloadString = '';
    try {
      payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload);
    } catch (e) {
      payloadString = '[Unable to parse]';
    }

    const isRisk = scanForPII(payloadString);

    const entry: LogEntry = {
      id: crypto.randomUUID(),
      url,
      payload: payloadString,
      timestamp,
      piiDetected: isRisk,
      provider: getProvider(url)
    };

    chrome.storage.local.get(['logs'], (result) => {
      const logs = result.logs || [];
      logs.unshift(entry);
      chrome.storage.local.set({ logs: logs.slice(0, 100) });
    });
  }
});

async function auditExtensions() {
  const extensions = await chrome.management.getAll();
  const AI_KEYWORDS = ['chatgpt', 'openai', 'anthropic', 'ai ', 'copilot', 'bard', 'gemini', 'simplify'];
  const shadowExtensions = extensions.filter(ext => {
    if (!ext.enabled || ext.id === chrome.runtime.id) return false;
    const name = ext.name.toLowerCase();
    const description = ext.description.toLowerCase();
    return AI_KEYWORDS.some(key => name.includes(key) || description.includes(key));
  });
  chrome.storage.local.set({ shadowExtensions: shadowExtensions.map(ext => ({
    name: ext.name, id: ext.id, enabled: ext.enabled
  })) });
}

chrome.runtime.onInstalled.addListener(auditExtensions);
chrome.runtime.onStartup.addListener(auditExtensions);
setInterval(auditExtensions, 1000 * 60 * 60);