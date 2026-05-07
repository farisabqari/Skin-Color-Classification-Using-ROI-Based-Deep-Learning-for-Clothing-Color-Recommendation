import React, { useEffect, useMemo, useState } from "react";
import Palette from "./Palette";
import { Shirt, Check, AlertTriangle, Sparkles, Activity, Layers, Target, Info } from "lucide-react";

const clampScore = (v) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

const getTier = (score) => {
  if (score == null) return { label: "Custom Analysis", tone: "indigo", desc: "Experimental parameter override engaged." };
  if (score >= 80) return { label: "Optimal Match", tone: "emerald", desc: "Exceptional chromatic harmony detected." };
  if (score >= 70) return { label: "Strong Synergy", tone: "green", desc: "High compatibility across all spectrums." };
  if (score >= 55) return { label: "Moderate Balance", tone: "amber", desc: "Acceptable contrast with minor dissonance." };
  return { label: "Low Alignment", tone: "rose", desc: "Significant chromatic conflict identified." };
};

const toneStyles = {
  indigo: "text-indigo-600 border-indigo-100 bg-indigo-50 shadow-sm",
  emerald: "text-emerald-600 border-emerald-100 bg-emerald-50 shadow-sm",
  green: "text-green-600 border-green-100 bg-green-50 shadow-sm",
  amber: "text-amber-600 border-amber-100 bg-amber-50 shadow-sm",
  rose: "text-rose-600 border-rose-100 bg-rose-50 shadow-sm",
};

const MetricItem = ({ label, value, icon: Icon, percentage }) => (
  <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 border border-slate-100 transition-all hover:bg-slate-100">
    <div className="flex items-center gap-3">
      <div className="p-2 rounded-lg bg-white text-slate-400 shadow-sm">
        <Icon size={14} />
      </div>
      <span className="text-[10px] font-black uppercase tracking-[0.15em] text-slate-500">{label}</span>
    </div>
    <div className="flex items-center gap-4">
      <div className="w-24 h-1 bg-slate-200 rounded-full overflow-hidden hidden sm:block">
        <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${percentage}%` }} />
      </div>
      <span className="text-xs font-mono text-slate-900 min-w-[2.5rem] text-right">{value}</span>
    </div>
  </div>
);

const ColorComparison = ({ skinColor, recommendation, onTryOn }) => {
  const [selectedColor, setSelectedColor] = useState(null);
  const [customColor, setCustomColor] = useState("#6366f1");

  useEffect(() => {
    if (recommendation?.good?.length) setSelectedColor(recommendation.good[0]);
  }, [recommendation]);

  const selectedHex = selectedColor?.hex;
  const score = useMemo(() => clampScore(selectedColor?.score), [selectedColor]);
  const tier = useMemo(() => getTier(score), [score]);
  const currentStyle = toneStyles[tier.tone];

  const handleColorSelect = (color) => setSelectedColor(color);

  const handleCustomColorChange = (e) => {
    const hex = e.target.value;
    setCustomColor(hex);
    setSelectedColor({ name: "Custom Probe", hex, score: null, reason: "Manual override protocol" });
  };

  const safeTryOn = () => {
    if (typeof onTryOn === "function" && selectedHex) onTryOn(selectedHex);
  };

  if (!skinColor || !selectedColor) return null;

  return (
    <div className="animate-slide-up space-y-10">
      <div className="text-center">
         <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.5em] mb-4">Recommendation Engine</h3>
      </div>
      
      {/* Studio Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-8">
           <div className="relative overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white p-12 shadow-2xl">
              <div className="absolute inset-0 bg-gradient-to-br from-indigo-50/30 via-transparent to-rose-50/30 opacity-50 pointer-events-none" />
              
              <div className="relative flex flex-col md:flex-row items-center justify-center gap-16 md:gap-24">
                 <div className="relative">
                    <div className="absolute inset-0 bg-indigo-500/10 blur-2xl rounded-full opacity-20 animate-pulse" />
                    <div className="relative w-32 h-32 rounded-3xl border-4 border-white shadow-2xl p-1 bg-white">
                       <div className="w-full h-full rounded-2xl" style={{ background: skinColor }} />
                       <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 whitespace-nowrap">Subject Data</div>
                    </div>
                 </div>

                 <div className="flex items-center gap-4">
                    <div className="h-px w-8 bg-slate-200" />
                    <div className="relative h-12 w-12 rounded-full border border-slate-100 flex items-center justify-center bg-white shadow-sm group">
                       <Layers size={18} className="text-indigo-600 group-hover:scale-110 transition-transform" />
                    </div>
                    <div className="h-px w-8 bg-slate-200" />
                 </div>

                 <div className="relative">
                    <div className="absolute inset-0 bg-indigo-500/10 blur-2xl rounded-full opacity-20 animate-pulse" />
                    <div className="relative w-32 h-32 rounded-3xl border-4 border-white shadow-2xl p-1 bg-white">
                       <div className="w-full h-full rounded-2xl transition-colors duration-500" style={{ background: selectedHex }} />
                       <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 text-[9px] font-black uppercase tracking-[0.3em] text-slate-400 whitespace-nowrap">Chromatic Selection</div>
                    </div>
                 </div>
              </div>

              <div className="mt-20 flex flex-col items-center">
                 <div className="inline-flex items-center gap-2 rounded-full bg-slate-50 border border-slate-100 px-5 py-2 mb-8">
                    <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Workbench Engine Active</span>
                 </div>

                 <button
                   onClick={safeTryOn}
                   className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-slate-900 px-12 py-5 text-sm font-black uppercase tracking-widest text-white transition-all hover:bg-slate-800 hover:scale-105 active:scale-95 shadow-xl"
                 >
                   <Shirt size={18} className="text-white" />
                   Generate Try-On
                 </button>
                 
                 <div className="mt-6 flex items-center gap-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <span className="text-slate-900">{selectedColor.name}</span>
                    <div className="h-1 w-1 rounded-full bg-slate-300" />
                    <span className="font-mono text-indigo-600">{selectedHex}</span>
                 </div>
              </div>
           </div>
        </div>

        <div className="lg:col-span-4 space-y-6">
           {/* Diagnostic Panel */}
           <div className={`relative overflow-hidden rounded-[2.5rem] border p-8 transition-all duration-500 ${currentStyle}`}>
              <div className="relative z-10">
                 <div className="flex items-center justify-between mb-6">
                    <div className="text-[10px] font-black uppercase tracking-[0.4em] opacity-60">Harmony Index</div>
                    <Activity size={16} className="opacity-40" />
                 </div>
                 
                 <div className="flex items-baseline gap-2 mb-2">
                    <div className="text-5xl font-black tracking-tighter leading-none">{score || "100"}</div>
                    <div className="text-lg font-black opacity-40 uppercase tracking-tighter">accuracy</div>
                 </div>

                 <div className="text-sm font-black uppercase tracking-widest mb-6">{tier.label}</div>
                 <p className="text-sm font-medium leading-relaxed opacity-70 italic mb-8 border-l-2 border-current pl-4">
                    "{tier.desc}"
                 </p>

                 <div className="space-y-4">
                    <MetricItem label="Chromatic Contrast" value={score ? `${score/10}/10` : "6/10"} icon={Target} percentage={score || 60} />
                    <MetricItem label="Harmonic Balance" value={score ? "OPT" : "Calculated"} icon={Sparkles} percentage={85} />
                 </div>
              </div>
           </div>

           {/* Manual Override */}
           <div className="rounded-[2.5rem] border border-slate-100 bg-white p-8 shadow-xl">
              <div className="flex items-center justify-between mb-6">
                 <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Custom Probe</div>
                 <Layers size={14} className="text-slate-200" />
              </div>
              <div className="flex items-center gap-4">
                 <div className="relative h-12 w-12 rounded-xl border border-slate-200 shadow-inner overflow-hidden flex-shrink-0 bg-slate-50">
                    <input
                      type="color"
                      value={customColor}
                      onChange={handleCustomColorChange}
                      className="absolute inset-0 h-[200%] w-[200%] -translate-x-1/4 -translate-y-1/4 cursor-pointer opacity-0"
                    />
                    <div className="h-full w-full" style={{ backgroundColor: customColor }} />
                 </div>
                 <div className="min-w-0 flex-1">
                    <div className="text-[10px] font-black text-slate-900 uppercase tracking-widest mb-1">Override Recommendations</div>
                    <div className="text-[10px] font-mono text-slate-400 uppercase">Input manual HEX override</div>
                 </div>
              </div>
           </div>
        </div>
      </div>

      {/* Palette Matrix */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Palette
          title="Recommended Palette"
          icon={<Check size={16} className="text-emerald-500" />}
          colors={recommendation?.good || []}
          selectedHex={selectedHex}
          onSelect={handleColorSelect}
          type="good"
        />
        <Palette
          title="Avoid Palette"
          icon={<AlertTriangle size={16} className="text-rose-500" />}
          colors={recommendation?.avoid || []}
          selectedHex={selectedHex}
          onSelect={handleColorSelect}
          type="bad"
        />
      </div>
    </div>
  );
};

export default ColorComparison;
