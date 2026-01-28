// This script runs in the ISOLATED world and acts as a bridge
const handleMessage = (event: MessageEvent) => {
  if (event.source !== window) return;
  
  if (event.data?.type === 'OXIMY_DATA_CAPTURE') {
    // Check if the extension context is still valid
    if (!chrome.runtime?.id) {
      console.log('Oximy: Extension context invalidated. Cleaning up bridge...');
      window.removeEventListener('message', handleMessage);
      return;
    }

    try {
      chrome.runtime.sendMessage({
        type: 'SHADOW_AI_REQUEST',
        url: event.data.url,
        payload: event.data.payload,
        timestamp: event.data.timestamp
      }, () => {
        // Catch the last error to prevent "Unchecked runtime.lastError" noise
        if (chrome.runtime.lastError) {
          // Silent catch
        }
      });
    } catch (err) {
      // If we're here, the context is definitely gone
      window.removeEventListener('message', handleMessage);
    }
  }
};

window.addEventListener('message', handleMessage);
console.log('Oximy: Bridge script active.');