import React, { useEffect, useState } from 'react';
import { Shield, AlertTriangle, Activity, Download, ExternalLink } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { estimateTokens, calculateCost } from './lib/utils';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface LogEntry {
  id: string;
  url: string;
  payload: string;
  timestamp: number;
  piiDetected: boolean;
  provider: string;
}

interface ShadowExtension {
  name: string;
  id: string;
  enabled: boolean;
}

const App: React.FC = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [shadowExts, setShadowExts] = useState<ShadowExtension[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = () => {
      chrome.storage.local.get(['logs', 'shadowExtensions'], (result) => {
        setLogs(result.logs || []);
        setShadowExts(result.shadowExtensions || []);
        setLoading(false);
      });
    };

    fetchData();
    const interval = setInterval(fetchData, 2000);
    return () => clearInterval(interval);
  }, []);

  const riskCount = logs.filter(l => l.piiDetected).length;
  const totalTokens = logs.reduce((acc, log) => acc + estimateTokens(log.payload), 0);
  const totalSpend = logs.reduce((acc, log) => acc + calculateCost(estimateTokens(log.payload), log.provider), 0);

  return (
    <div className="w-[350px] p-4 bg-background min-h-[400px] flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div className="flex items-center gap-2">
          <div className="bg-accent/20 p-1.5 rounded-lg">
            <Shield className="w-5 h-5 text-accent" />
          </div>
          <h1 className="text-lg font-bold tracking-tight">ShadowGuard</h1>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-medium uppercase tracking-widest text-white/40">
          <button 
            onClick={() => chrome.tabs.create({ url: 'dashboard.html' })}
            className="hover:text-white transition-colors flex items-center gap-1 bg-white/5 px-2 py-1 rounded border border-white/10"
          >
            Insights Dashboard <ExternalLink className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-white/5 rounded-xl p-3 border border-white/10">
          <div className="text-white/40 text-[10px] font-bold uppercase mb-1 flex items-center gap-1" title="Estimated cost if routed through Enterprise APIs">
            <Activity className="w-3 h-3" /> Market Value
          </div>
          <div className="text-lg font-semibold text-accent">${totalSpend.toFixed(2)}</div>
          <div className="text-[9px] text-white/30 truncate">{totalTokens.toLocaleString()} tokens</div>
        </div>
        <div className={cn(
          "rounded-xl p-3 border transition-colors",
          riskCount > 0 ? "bg-danger/10 border-danger/20" : "bg-white/5 border-white/10"
        )}>
          <div className={cn(
            "text-[10px] font-bold uppercase mb-1 flex items-center gap-1",
            riskCount > 0 ? "text-danger" : "text-white/40"
          )}>
            <AlertTriangle className="w-3 h-3" /> Risk Score
          </div>
          <div className={cn(
            "text-lg font-semibold",
            riskCount > 0 ? "text-danger" : "text-white"
          )}>{riskCount > 0 ? 'CRITICAL' : 'SECURE'}</div>
          <div className="text-[9px] opacity-40 truncate">{riskCount} violations</div>
        </div>
      </div>

      {/* Shadow Audit */}
      {shadowExts.length > 0 && (
        <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3">
          <div className="text-orange-500 text-[10px] font-bold uppercase tracking-wider mb-2 flex items-center gap-1">
            <Shield className="w-3 h-3" /> Unmanaged AI Extensions
          </div>
          <div className="space-y-1">
            {shadowExts.slice(0, 2).map(ext => (
              <div key={ext.id} className="text-[11px] text-white/70 flex items-center gap-2 text-ellipsis overflow-hidden whitespace-nowrap">
                <div className="w-1 h-1 rounded-full bg-orange-500" />
                {ext.name}
              </div>
            ))}
            {shadowExts.length > 2 && (
              <div className="text-[9px] text-white/30 pl-3">+{shadowExts.length - 2} more detected</div>
            )}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="flex-1 flex flex-col gap-2 overflow-hidden">
        <div className="flex items-center justify-between text-xs font-medium text-white/40 px-1">
          <span>Recent Activity</span>
          <button className="hover:text-white transition-colors flex items-center gap-1">
            View All <ExternalLink className="w-3 h-3" />
          </button>
        </div>
        
        <div className="max-h-[200px] overflow-y-auto pr-1 space-y-2 custom-scrollbar overflow-x-hidden">
          {loading ? (
            <div className="flex items-center justify-center h-20 text-white/20 text-sm italic">
              Scanning...
            </div>
          ) : logs.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-32 text-center border border-dashed border-white/10 rounded-xl">
              <div className="text-white/20 text-xs">No AI activity detected yet.</div>
            </div>
          ) : (
            logs.map(log => (
              <div key={log.id} className="bg-white/5 border border-white/10 rounded-lg p-2 flex items-center justify-between group hover:bg-white/10 transition-colors">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-white/80">{log.provider}</span>
                  <span className="text-[10px] text-white/40">{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
                {log.piiDetected && (
                  <div className="bg-danger/20 text-danger text-[10px] font-bold px-1.5 py-0.5 rounded uppercase">
                    PII Risk
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Footer */}
      <button 
        onClick={() => {
          const blob = new Blob([JSON.stringify(logs, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `oximy-logs-${new Date().toISOString().split('T')[0]}.json`;
          a.click();
        }}
        className="w-full bg-white/5 hover:bg-white/10 border border-white/10 text-white/60 hover:text-white text-xs font-medium py-2 rounded-lg flex items-center justify-center gap-2 transition-all active:scale-95"
      >
        <Download className="w-3 h-3" /> Export Security Log
      </button>
    </div>
  );
};

export default App;
