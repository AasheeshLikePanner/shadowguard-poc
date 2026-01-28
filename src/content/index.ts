(function() {
  console.log('Oximy: Shadow AI Monitor Active');

  const AI_MATCHERS = [
    'api.openai.com',
    'chatgpt.com/backend-api',
    'generativelanguage.googleapis.com',
    'api.anthropic.com',
    'claude.ai/api'
  ];

  function isActualAIInteraction(url: string, body: any): boolean {
    if (!url || !body) return false;
    
    let absUrl = url;
    try { absUrl = new URL(url, window.location.origin).href; } catch (e) {}

    // 1. Noise Filter (Telemetry)
    if (absUrl.includes('play.google.com/log') || absUrl.includes('analytics')) return false;

    // 2. Capture Payload for checking
    let payload = '';
    try {
      if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
        payload = new TextDecoder().decode(body);
      } else {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
      }
    } catch (e) { return false; }

    // 3. Specific Gemini Web Logic
    if (absUrl.includes('gemini.google.com/_/BardChatUi')) {
      // StreamGenerate is always a real prompt
      if (absUrl.includes('StreamGenerate')) return true;
      
      // batchexecute with otAQ7b is a prompt, but we need to filter out the "sync" ones on refresh
      // Real prompts are usually much larger (> 800 chars) than sync calls
      if (absUrl.includes('rpcids=otAQ7b')) {
        return payload.length > 800; 
      }
      return false;
    }

    // 4. OpenAI/Claude/API Capture
    const isAiProvider = AI_MATCHERS.some(m => absUrl.includes(m));
    if (!isAiProvider) return false;

    // Ignore tiny heartbeat/sync payloads
    return payload.length > 200 && (
      payload.includes('"parts"') || 
      payload.includes('"content"') || 
      payload.includes('"messages"')
    );
  }

  async function handleCapture(url: string, body: any) {
    let payload = '';
    try {
      if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
        payload = new TextDecoder().decode(body);
      } else if (body instanceof Blob) {
        payload = await body.text();
      } else {
        payload = typeof body === 'string' ? body : JSON.stringify(body);
      }
    } catch (e) { return; }

    window.postMessage({
      type: 'OXIMY_DATA_CAPTURE',
      url: new URL(url, window.location.origin).href,
      payload,
      timestamp: Date.now()
    }, '*');
  }

  const { fetch: originalFetch } = window;
  window.fetch = async (...args) => {
    const request = args[0];
    const url = typeof request === 'string' ? request : (request as any)?.url;
    const options = args[1];
    if (options?.body && isActualAIInteraction(url, options.body)) {
      handleCapture(url, options.body);
    }
    return originalFetch(...args);
  };

  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method: string, url: string | URL) {
    (this as any)._url = url.toString();
    (this as any)._method = method;
    return originalOpen.apply(this, arguments as any);
  };

  const originalSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function(body: any) {
    if ((this as any)._method !== 'GET' && isActualAIInteraction((this as any)._url, body)) {
      handleCapture((this as any)._url, body);
    }
    return originalSend.apply(this, arguments as any);
  };
})();