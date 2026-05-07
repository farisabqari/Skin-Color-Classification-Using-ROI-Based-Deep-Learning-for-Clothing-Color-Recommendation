import React from "react";
import { Loader2, ShieldCheck, Cpu, Database } from "lucide-react";

const LoadingState = () => {
  return (
    <div className="flex flex-col items-center justify-center py-24 animate-fade-in">
      {/* Neural Core Animation */}
      <div className="relative mb-16">
        <div className="absolute inset-0 bg-indigo-500 blur-[60px] opacity-10 animate-pulse" />
        <div className="relative flex h-32 w-32 items-center justify-center rounded-[3rem] border border-slate-100 bg-white shadow-xl">
          <Loader2 className="h-16 w-16 text-indigo-600 animate-spin" strokeWidth={1} />
        </div>
      </div>

      <div className="text-center max-w-sm px-6">
        <h3 className="text-2xl font-black tracking-tighter text-slate-900 mb-4 uppercase">
          Neural Core <span className="text-indigo-600">Processing</span>
        </h3>
        <p className="text-sm font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
          Initializing biometric capture and chromatic mapping sequence...
        </p>
      </div>

      {/* Progress Indicators */}
      <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-8 w-full max-w-2xl px-6">
        <div className="flex flex-col items-center gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-emerald-500 shadow-sm">
            <ShieldCheck size={20} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Biometrics OK</span>
        </div>

        <div className="flex flex-col items-center gap-3">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-indigo-600 shadow-sm">
            <Cpu size={20} className="animate-pulse" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">Logic Engine Active</span>
        </div>

        <div className="flex flex-col items-center gap-3 opacity-40">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 text-slate-400 shadow-sm">
            <Database size={20} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Syncing Data</span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-16 w-full max-w-md h-1.5 bg-slate-100 rounded-full overflow-hidden shadow-inner">
        <div className="h-full bg-indigo-600 animate-loading-shimmer" style={{ width: '100%', backgroundSize: '200% 100%' }} />
      </div>
    </div>
  );
};

export default LoadingState;
