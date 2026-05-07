import React, { useMemo, useState } from "react";
import { Globe, Shirt, Sparkles, Sun, Info, ArrowLeft, Download, Maximize2 } from "lucide-react";
import ColorComparison from "./ColorComparison";

const SegmentedButton = ({ active, onClick, children }) => (
  <button
    type="button"
    onClick={onClick}
    className={[
      "px-4 py-2 text-xs font-bold rounded-xl transition-all duration-300",
      active
        ? "bg-slate-900 text-white shadow-lg scale-105"
        : "text-slate-500 hover:text-slate-900 hover:bg-slate-100",
    ].join(" ")}
  >
    {children}
  </button>
);

const MetricPill = ({ label, value, dotClass }) => (
  <div className="inline-flex items-center gap-2 rounded-xl bg-white border border-slate-100 px-4 py-2 text-xs font-bold text-slate-900 shadow-sm">
    {dotClass ? <span className={`h-2 w-2 rounded-full ${dotClass} animate-pulse`} /> : null}
    <span className="text-slate-400 font-medium uppercase tracking-wider text-[10px]">{label}</span>
    <span className="text-slate-900 tracking-tight">{value}</span>
  </div>
);

const StatCard = ({ icon, label, value, suffix, hint }) => (
  <div className="group rounded-3xl border border-slate-100 bg-white p-6 transition-all duration-500 hover:border-indigo-100 hover:shadow-xl">
    <div className="flex items-center justify-between mb-4">
      <div className="p-3 rounded-2xl bg-slate-50 text-indigo-600 group-hover:text-white group-hover:bg-indigo-600 transition-all duration-500">
        {icon}
      </div>
      {hint ? (
        <span className="rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-widest border border-slate-100">
          {hint}
        </span>
      ) : null}
    </div>

    <div>
      <div className="text-3xl font-extrabold text-slate-900 tracking-tighter">
        {value}
        {suffix ? <span className="text-slate-400 text-lg ml-1">{suffix}</span> : null}
      </div>
      <div className="mt-1 text-xs font-bold text-slate-400 uppercase tracking-widest">{label}</div>
    </div>
  </div>
);

const ResultsSection = ({ results, onTryOn, onReset }) => {
  const [viewMode, setViewMode] = useState("detection"); // original | detection | tryon
  const [tryOnImage, setTryOnImage] = useState(null);
  const [debugOverlay, setDebugOverlay] = useState(null);
  const [showDebug, setShowDebug] = useState(false);

  if (!results?.results?.length) return null;

  const mainResult = results.results[0];
  const recommendation = mainResult?.recommendation;
  const skinColorHex = mainResult?.skin_color?.hex;

  const confidencePct = useMemo(() => {
    const c = mainResult?.confidence;
    if (!Number.isFinite(c)) return "—";
    return (c * 100).toFixed(1);
  }, [mainResult?.confidence]);

  const brightness = useMemo(() => {
    const b = mainResult?.brightness;
    return Number.isFinite(b) ? b.toFixed(0) : "—";
  }, [mainResult?.brightness]);

  const faceVisibility = useMemo(() => {
    const r = mainResult?.skin_ratio;
    return Number.isFinite(r) ? (r * 100).toFixed(0) : "—";
  }, [mainResult?.skin_ratio]);

  const handleTryOn = async (colorHex) => {
    if (!onTryOn) return;
    const result = await onTryOn(colorHex);
    if (result) {
      if (typeof result === "object") {
        setTryOnImage(result.tryon_image);
        setDebugOverlay(result.debug_overlay);
      } else {
        setTryOnImage(result);
        setDebugOverlay(null);
      }
      setViewMode("tryon");
      setShowDebug(false);
    }
  };

  return (
    <section className="mt-12 space-y-12 animate-slide-up">
      {/* Header with quick actions */}
      <div className="flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tighter">
            Neural Analysis <span className="text-indigo-600">Report</span>
          </h2>
          <p className="mt-2 text-slate-500 font-medium">
            High-precision detection and color theory insights.
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={onReset}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-all"
          >
            <ArrowLeft size={14} />
            Reset Analysis
          </button>
          <button className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-xs font-bold text-white hover:bg-indigo-500 shadow-lg transition-all">
            <Download size={14} />
            Export Data
          </button>
        </div>
      </div>

      {/* Summary Pills */}
      <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 animate-reveal" style={{ animationDelay: '0.1s' }}>
        <MetricPill label="Tone" value={mainResult?.skin_tone?.toUpperCase() || "—"} />
        <MetricPill label="Season" value={recommendation?.season || "—"} />
        <MetricPill
          label="Undertone"
          value={recommendation?.undertone || "—"}
          dotClass={recommendation?.undertone === "Warm" ? "bg-amber-500" : "bg-blue-500"}
        />
        <MetricPill label="Confidence" value={`${confidencePct}%`} />
      </div>

      {/* Main Analysis Grid */}
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 animate-reveal" style={{ animationDelay: '0.2s' }}>
        {/* Left: Interactive Preview */}
        <div className="lg:col-span-7">
          <div className="relative group overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white shadow-2xl transition-all duration-500 hover:shadow-indigo-500/10">
            {/* Control Bar */}
            <div className="absolute top-6 left-6 right-6 z-20 flex items-center justify-between pointer-events-none">
              <div className="flex items-center gap-2 rounded-xl bg-white/80 backdrop-blur-md border border-slate-100 px-3 py-1.5 pointer-events-auto shadow-sm">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-[10px] font-bold text-slate-900 uppercase tracking-widest">Live Engine</span>
              </div>
              
              <div className="flex items-center gap-2 rounded-2xl bg-white/80 backdrop-blur-md border border-slate-200 p-1.5 pointer-events-auto shadow-xl">
                <SegmentedButton active={viewMode === "original"} onClick={() => setViewMode("original")}>Original</SegmentedButton>
                <SegmentedButton active={viewMode === "detection"} onClick={() => setViewMode("detection")}>Neural</SegmentedButton>
                <SegmentedButton active={viewMode === "tryon"} onClick={() => setViewMode("tryon")}>Try-On</SegmentedButton>
              </div>
            </div>

            {/* Image Canvas */}
            <div className="relative aspect-[4/3] bg-slate-50 flex items-center justify-center overflow-hidden">
               {/* Viewfinder elements */}
               <div className="absolute inset-8 border border-slate-200 pointer-events-none opacity-50">
                  <div className="absolute top-0 left-0 w-4 h-4 border-t-2 border-l-2 border-slate-300" />
                  <div className="absolute top-0 right-0 w-4 h-4 border-t-2 border-r-2 border-slate-300" />
                  <div className="absolute bottom-0 left-0 w-4 h-4 border-b-2 border-l-2 border-slate-300" />
                  <div className="absolute bottom-0 right-0 w-4 h-4 border-b-2 border-r-2 border-slate-300" />
               </div>

              {viewMode === "original" && (
                <img src={results.original_image} className="h-full w-full object-contain animate-fade-in" alt="Original" />
              )}

              {viewMode === "detection" && (
                <img src={results.annotated_image} className="h-full w-full object-contain animate-fade-in" alt="Neural Detection" />
              )}

              {viewMode === "tryon" && (
                <div className="relative h-full w-full animate-fade-in">
                  {tryOnImage ? (
                    <>
                      <img
                        src={showDebug && debugOverlay ? debugOverlay : tryOnImage}
                        className="h-full w-full object-contain"
                        alt="Try-On"
                      />
                      {debugOverlay && (
                        <div className="absolute bottom-8 right-8">
                          <button
                            type="button"
                            onClick={() => setShowDebug(!showDebug)}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                              showDebug ? "bg-emerald-500 text-white shadow-lg" : "bg-white/80 backdrop-blur-md text-slate-900 border border-slate-200 hover:bg-white"
                            }`}
                          >
                            <Maximize2 size={14} />
                            {showDebug ? "Mask Active" : "Debug Mask"}
                          </button>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center h-full text-center p-12">
                      <div className="mb-6 p-6 rounded-3xl bg-slate-50 border border-slate-100 text-slate-400">
                        <Shirt size={48} strokeWidth={1.5} />
                      </div>
                      <h4 className="text-xl font-bold text-slate-900 mb-2">Virtual Atelier</h4>
                      <p className="text-slate-500 text-sm max-w-xs">Select a recommendation below to initiate the virtual try-on engine.</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Analytical Insights */}
        <div className="lg:col-span-5 space-y-8">
          {/* Core Insights Panel */}
          <div className="relative overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white p-8 shadow-2xl">
            <div className="absolute -top-20 -right-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-[80px]" />
            
            <div className="relative">
              <div className="flex items-center gap-3 mb-8">
                <div className="p-2.5 rounded-xl bg-slate-50 text-indigo-600 border border-slate-100">
                  <Info size={20} />
                </div>
                <h3 className="text-xl font-extrabold text-slate-900 tracking-tight uppercase">Feature Analysis</h3>
              </div>

              <div className="space-y-8">
                <div>
                   <div className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] mb-3">Detected Complexion</div>
                   <div className="flex items-center gap-4">
                      <div className="h-16 w-16 rounded-3xl border border-slate-200 shadow-2xl" style={{ backgroundColor: skinColorHex }} />
                      <div>
                         <div className="text-2xl font-black text-slate-900 capitalize leading-none mb-2">
                           {mainResult?.skin_tone?.replace("_", " ")}
                         </div>
                         <div className="text-sm font-mono text-indigo-600 tracking-wider uppercase">{skinColorHex}</div>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="p-5 rounded-3xl bg-slate-50 border border-slate-100 transition-colors hover:bg-slate-100 text-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Season</div>
                    <div className="text-xl font-black text-slate-900">{recommendation?.season || "—"}</div>
                  </div>
                  <div className="p-5 rounded-3xl bg-slate-50 border border-slate-100 transition-colors hover:bg-slate-100 text-center">
                    <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">Undertone</div>
                    <div className="flex items-center justify-center gap-2">
                       <div className={`h-2.5 w-2.5 rounded-full ${recommendation?.undertone === "Warm" ? "bg-amber-500 shadow-sm" : "bg-blue-500 shadow-sm"}`} />
                       <div className="text-xl font-black text-slate-900">{recommendation?.undertone || "—"}</div>
                    </div>
                  </div>
                </div>

                {recommendation?.description && (
                  <div className="relative p-6 rounded-3xl bg-indigo-50 border border-indigo-100">
                    <Sparkles className="absolute top-4 right-4 text-indigo-400 opacity-40" size={24} />
                    <p className="text-sm text-slate-600 leading-relaxed font-medium italic">
                      “{recommendation.description}”
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Environmental Metrics */}
          <div className="grid grid-cols-2 gap-4">
            <StatCard icon={<Sun size={20} />} label="Luminance" value={brightness} suffix="lux" hint="Stable" />
            <StatCard icon={<Globe size={20} />} label="Coverage" value={faceVisibility} suffix="%" hint="Optimal" />
          </div>
        </div>
      </div>

      {/* Recommended Palettes */}
      <ColorComparison
        skinColor={skinColorHex}
        recommendation={recommendation}
        onTryOn={handleTryOn}
      />
    </section>
  );
};

export default ResultsSection;
