(function() {
  console.log('Oximy: Interceptor initializing...');

  const AI_ENDPOINTS = [
    'api.openai.com',
    'chatgpt.com',
    'openai.com',
    'gemini.google.com',
    'google.com/search',
    'generativelanguage.googleapis.com',
    'api.anthropic.com',
    'claude.ai',
    'api.groq.com',
    'perplexity.ai'
  ];

  function isAIEndpoint(url) {
    if (!url) return false;
    const match = AI_ENDPOINTS.some(endpoint => url.includes(endpoint));
    if (match) console.log('Oximy: Matched AI Endpoint:', url);
    return match;
  }

  async function logRequest(url, body) {
    if (!body) return;
    console.log('Oximy: Processing payload for', url);

    let payload = body;
    try {
      if (body instanceof ArrayBuffer || ArrayBuffer.isView(body)) {
        payload = new TextDecoder().decode(body);
      } else if (body instanceof Blob) {
        payload = await body.text();
      } else if (typeof body !== 'string') {
        payload = JSON.stringify(body);
      }
    } catch (e) {
      payload = '[Unparseable Data]';
    }
    
    window.postMessage({
      type: 'SHADOW_AI_REQUEST',
      url,
      payload,
      timestamp: Date.now()
    }, '*');
  }

  // Intercept Fetch
  const originalFetch = window.fetch;
  window.fetch = async function(...args) {
    const url = typeof args[0] === 'string' ? args[0] : args[0]?.url;
    
    if (isAIEndpoint(url)) {
      const options = args[1];
      if (options && options.body) {
        logRequest(url, options.body);
      }
    }
    return originalFetch.apply(this, args);
  };

  // Intercept XHR
  const originalOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function(method, url) {
    this._url = url;
    return originalOpen.apply(this, arguments);
  };

  const originalSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function(body) {
    if (isAIEndpoint(this._url)) {
      logRequest(this._url, body);
    }
    return originalSend.apply(this, arguments);
  };

  console.log('Oximy: Hooks installed successfully');
})();