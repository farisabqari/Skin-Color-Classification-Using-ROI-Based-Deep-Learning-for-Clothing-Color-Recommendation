import React, { useRef, useState, useCallback, useEffect } from "react";
import Webcam from "react-webcam";
import { Camera, RefreshCw, Check, AlertCircle, Sparkles, Activity } from "lucide-react";

const WebcamView = ({ onCapture }) => {
  const webcamRef = useRef(null);
  const [isReady, setIsReady] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [countdown, setCountdown] = useState(null);

  const capture = useCallback(() => {
    const imageSrc = webcamRef.current.getScreenshot();
    if (imageSrc) {
      const base64Data = imageSrc.split(",")[1];
      onCapture(base64Data);
    }
  }, [webcamRef, onCapture]);

  const startCountdown = () => {
    setCountdown(3);
  };

  useEffect(() => {
    if (countdown === null) return;
    if (countdown === 0) {
      capture();
      setCountdown(null);
      return;
    }

    const timer = setTimeout(() => {
      setCountdown(countdown - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown, capture]);

  return (
    <div className="mx-auto w-full max-w-4xl animate-fade-in">
      <div className="relative group overflow-hidden rounded-[3rem] border border-white/10 bg-white/5 p-6 sm:p-10 shadow-2xl backdrop-blur-md">
        <div className="absolute -left-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-[80px]" />
        
        <div className="relative aspect-video overflow-hidden rounded-[2.5rem] bg-[#0a0a0a] border border-white/10 shadow-inner">
          {/* Viewfinder Overlay */}
          <div className="absolute inset-8 border border-white/10 pointer-events-none z-10 opacity-50">
             <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/40" />
             <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/40" />
             <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/40" />
             <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/40" />
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 border border-white/10 rounded-full flex items-center justify-center">
                <div className="w-1 h-1 bg-indigo-500 rounded-full animate-ping" />
             </div>
          </div>

          {!hasError ? (
            <Webcam
              audio={false}
              ref={webcamRef}
              screenshotFormat="image/jpeg"
              onUserMedia={() => setIsReady(true)}
              onUserMediaError={() => setHasError(true)}
              className="h-full w-full object-cover grayscale-[0.3] brightness-[1.1] contrast-[1.1]"
              videoConstraints={{
                width: 1280,
                height: 720,
                facingMode: "user",
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-12 bg-rose-500/5">
              <div className="mb-6 p-6 rounded-3xl bg-rose-500/10 border border-rose-500/20 text-rose-500 shadow-2xl">
                <AlertCircle size={48} strokeWidth={1.5} />
              </div>
              <h4 className="text-xl font-bold text-white mb-2 uppercase tracking-tight">Camera Access Denied</h4>
              <p className="text-slate-400 text-sm max-w-xs font-medium">Please verify hardware permissions to initialize the biometric capture sequence.</p>
            </div>
          )}

          {/* Countdown Overlay */}
          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-sm z-20">
              <span className="text-9xl font-black text-white animate-pulse-glow tracking-tighter">
                {countdown}
              </span>
            </div>
          )}

          {/* Top Status */}
          <div className="absolute top-6 left-6 z-10 flex items-center gap-3">
             <div className="flex items-center gap-2 rounded-xl bg-black/40 backdrop-blur-md border border-white/10 px-3 py-1.5">
                <div className={`h-2 w-2 rounded-full ${isReady ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                <span className="text-[10px] font-black text-white uppercase tracking-widest">{isReady ? 'Optic Active' : 'Initializing'}</span>
             </div>
          </div>
        </div>

        {/* Controls */}
        <div className="mt-10 flex flex-col sm:flex-row items-center justify-between gap-6">
           <div className="flex flex-col gap-1 text-left">
              <div className="flex items-center gap-2 text-white">
                 <Activity size={14} className="text-indigo-400" />
                 <span className="text-sm font-black uppercase tracking-tight">Biometric Stream</span>
              </div>
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Position subject within the central viewfinder</p>
           </div>

           <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={startCountdown}
                disabled={!isReady || countdown !== null}
                className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-white px-10 py-5 text-xs font-black uppercase tracking-widest text-black transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:grayscale shadow-[0_0_25px_rgba(255,255,255,0.1)]"
              >
                <Camera size={18} />
                Capture Data
              </button>
              
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="p-5 rounded-2xl bg-white/5 border border-white/10 text-slate-400 hover:text-white hover:bg-white/10 transition-all hover:rotate-180 duration-700"
              >
                <RefreshCw size={20} />
              </button>
           </div>
        </div>
      </div>
      
      <div className="mt-8 flex items-center justify-center gap-6 text-[10px] font-black uppercase tracking-[0.3em] text-slate-600">
         <div className="flex items-center gap-2"><Check size={12} className="text-emerald-500" /> 1080p Stream</div>
         <div className="flex items-center gap-2"><Sparkles size={12} className="text-indigo-400" /> Neural Mapping</div>
      </div>
    </div>
  );
};

export default WebcamView;
