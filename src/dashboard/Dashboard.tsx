import React, { useEffect, useState } from 'react';
import { 
  Shield, AlertTriangle, Activity, Download, Search, 
  Layers, ChevronRight, X, MessageSquare, Copy
} from 'lucide-react';
import { estimateTokens, calculateCost, parseAIPayload } from '../lib/utils';

interface LogEntry {
  id: string;
  url: string;
  payload: string;
  timestamp: number;
  piiDetected: boolean;
  provider: string;
}

const ProviderLogo = ({ provider, size = 20 }: { provider: string, size?: number }) => {
  const p = provider.toLowerCase();
  let domain = 'openai.com';
  if (p.includes('gemini') || p.includes('google')) domain = 'gemini.google.com';
  if (p.includes('anthropic') || p.includes('claude')) domain = 'anthropic.com';
  if (p.includes('perplexity')) domain = 'perplexity.ai';
  if (p.includes('groq')) domain = 'groq.com';

  const logoUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=128`;

  return (
    <div className="flex items-center justify-center bg-zinc-900 border border-white/5 rounded-sm overflow-hidden" style={{ width: size + 8, height: size + 8 }}>
      <img 
        src={logoUrl} 
        alt={provider} 
        className="object-contain grayscale hover:grayscale-0 transition-all duration-300"
        style={{ width: size, height: size }}
        onError={(e) => {
          (e.target as HTMLImageElement).src = 'https://www.google.com/s2/favicons?domain=openai.com&sz=128';
        }}
      />
    </div>
  );
};

const Dashboard: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedLog, setSelectedLog] = useState<LogEntry | null>(null);

  useEffect(() => {
    chrome.storage.local.get(['logs'], (result) => {
      setLogs(result.logs || []);
    });
  }, []);

  const totalCost = logs.reduce((acc, l) => acc + calculateCost(estimateTokens(l.payload), l.provider), 0);
  const filteredLogs = logs.filter(l => 
    l.provider.toLowerCase().includes(searchTerm.toLowerCase()) || 
    parseAIPayload(l.payload).toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0a0a0a] text-zinc-400 font-sans flex antialiased selection:bg-white/10">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 h-full w-64 border-r border-zinc-900 bg-[#0a0a0a] flex flex-col">
        <div className="p-8 flex items-center gap-2.5">
          <div className="w-6 h-6 bg-white flex items-center justify-center rounded-sm">
            <Shield className="w-4 h-4 text-black" strokeWidth={3} />
          </div>
          <span className="text-white font-bold tracking-tighter text-base uppercase">ShadowGuard</span>
        </div>
        
        <nav className="flex-1 px-4 space-y-0.5">
          <div className="flex items-center gap-3 px-4 py-2 rounded-md text-white bg-zinc-900/50 font-medium text-sm cursor-pointer border border-white/5">
            <Activity className="w-4 h-4 text-zinc-400" /> Security Pulse
          </div>
          <div className="flex items-center gap-3 px-4 py-2 rounded-md hover:text-white hover:bg-zinc-900/30 transition-colors text-sm cursor-pointer text-zinc-600">
            <Layers className="w-4 h-4" /> Shadow Audit
          </div>
        </nav>

        <div className="p-8 mt-auto border-t border-zinc-900">
          <div className="flex items-center gap-2 text-[10px] font-bold text-zinc-700 uppercase tracking-widest">
            <div className="w-1 h-1 rounded-full bg-green-500" /> Live
          </div>
        </div>
      </aside>

      {/* Main Panel */}
      <main className="flex-1 ml-64 bg-[#0a0a0a]">
        <div className="h-14 border-b border-zinc-900 flex items-center justify-between px-10 bg-[#0a0a0a] sticky top-0 z-10">
          <div className="flex items-center gap-6">
            <h2 className="text-[10px] font-black text-zinc-700 uppercase tracking-widest">Control Center</h2>
            <div className="flex items-center gap-2 text-[11px] font-bold text-zinc-500 uppercase">
              Value Leak: <span className="text-white">${totalCost.toFixed(2)}</span>
            </div>
          </div>
          <button 
            onClick={() => {
              const data = JSON.stringify(logs, null, 2);
              const blob = new Blob([data], { type: 'application/json' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `oximy-audit.json`;
              a.click();
            }}
            className="text-[10px] font-black text-zinc-500 hover:text-white transition-colors uppercase tracking-widest"
          >
            Export Audit
          </button>
        </div>

        <div className="p-16 max-w-6xl">
          <div className="flex items-end justify-between mb-12">
            <div>
              <h1 className="text-white text-4xl font-bold tracking-tighter mb-2 italic">Activity Feed</h1>
              <p className="text-zinc-800 text-xs font-black uppercase tracking-widest">Intercepting 2.4k Endpoints</p>
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-800" />
              <input 
                type="text" 
                placeholder="Search prompt data..."
                className="bg-[#0a0a0a] border border-zinc-900 rounded-md py-1.5 pl-9 pr-4 text-[11px] focus:outline-none focus:border-zinc-700 w-64 text-zinc-300 placeholder:text-zinc-800 transition-all uppercase font-bold"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>

          <div className="border border-zinc-900 rounded-sm overflow-hidden">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-zinc-900/20 text-[10px] font-black text-zinc-700 uppercase tracking-[0.2em] border-b border-zinc-900">
                <tr>
                  <th className="px-8 py-4">Source</th>
                  <th className="px-8 py-4">Parsed Intent</th>
                  <th className="px-8 py-4">Risk</th>
                  <th className="px-8 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-900/50">
                {filteredLogs.map(log => (
                  <tr key={log.id} className="group hover:bg-zinc-900/20 transition-all cursor-pointer" onClick={() => setSelectedLog(log)}>
                    <td className="px-8 py-5">
                      <div className="flex items-center gap-3">
                        <ProviderLogo provider={log.provider} size={16} />
                        <span className="text-zinc-200 font-black text-[11px] uppercase tracking-tight">{log.provider}</span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      <div className="flex flex-col gap-0.5 max-w-lg">
                        <span className="text-zinc-400 font-medium truncate italic leading-relaxed">"{parseAIPayload(log.payload)}"</span>
                        <span className="text-[10px] text-zinc-800 font-black uppercase tracking-tighter mt-1">
                          {new Date(log.timestamp).toLocaleTimeString()}
                        </span>
                      </div>
                    </td>
                    <td className="px-8 py-5">
                      {log.piiDetected ? (
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-red-500/5 text-red-600 text-[9px] font-black uppercase tracking-tighter border border-red-500/10 shadow-[0_0_10px_rgba(220,38,38,0.1)]">
                          Breach Risk
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm bg-zinc-900 text-zinc-700 text-[9px] font-black uppercase tracking-tighter">
                          Secure
                        </div>
                      )}
                    </td>
                    <td className="px-8 py-5 text-right">
                      <ChevronRight className="w-4 h-4 text-zinc-900 group-hover:text-zinc-600 transition-colors ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredLogs.length === 0 && (
              <div className="py-24 text-center text-[10px] text-zinc-800 font-black uppercase tracking-[0.3em]">No Shadow Traffic</div>
            )}
          </div>
        </div>
      </main>

      {/* Minimalist Inspector */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/60 z-50 flex justify-end">
          <div className="h-full w-full max-w-lg bg-[#0a0a0a] border-l border-zinc-900 p-16 flex flex-col animate-in slide-in-from-right duration-200 shadow-2xl">
            <div className="flex justify-between items-center mb-20">
              <div className="flex items-center gap-3">
                <ProviderLogo provider={selectedLog.provider} size={24} />
                <h2 className="text-white text-2xl font-black italic tracking-tighter uppercase">{selectedLog.provider}</h2>
              </div>
              <button onClick={() => setSelectedLog(null)} className="text-zinc-800 hover:text-white transition-all">
                <X className="w-8 h-8" />
              </button>
            </div>

            <div className="p-12 flex-1 overflow-y-auto custom-scrollbar space-y-16">
              <section>
                <h4 className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.3em] mb-6 border-b border-zinc-900 pb-2">Captured Intent</h4>
                <div className="text-white text-2xl leading-relaxed font-bold tracking-tight italic break-words whitespace-pre-wrap">
                  "{parseAIPayload(selectedLog.payload)}"
                </div>
              </section>

              <section>
                <h4 className="text-[10px] font-black text-zinc-800 uppercase tracking-[0.3em] mb-6 border-b border-zinc-900 pb-2">Risk Assessment</h4>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Verdict</span>
                    <span className={`text-[10px] font-black uppercase tracking-widest ${selectedLog.piiDetected ? 'text-red-500' : 'text-green-500'}`}>
                      {selectedLog.piiDetected ? 'Critical Breach' : 'Clearance Pass'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest">Metadata</span>
                    <span className="text-[10px] font-mono text-zinc-500 uppercase">{new Date(selectedLog.timestamp).toLocaleString()}</span>
                  </div>
                </div>
              </section>

              {selectedLog.piiDetected && (
                <div className="p-6 bg-red-500/5 border border-red-500/10 rounded-sm">
                  <div className="flex items-center gap-2 mb-2 text-red-500">
                    <AlertTriangle className="w-4 h-4" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Sovereignty Warning</span>
                  </div>
                  <p className="text-[11px] text-red-500/80 font-bold leading-relaxed uppercase tracking-tighter">
                    Intercepted payload contains high-risk PII. usage violates organizational governance protocols.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-auto pt-12">
              <button 
                onClick={() => setSelectedLog(null)}
                className="w-full text-[10px] font-black text-white bg-zinc-900 border border-zinc-800 py-4 rounded-sm hover:bg-zinc-800 transition-all uppercase tracking-[0.3em]"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
