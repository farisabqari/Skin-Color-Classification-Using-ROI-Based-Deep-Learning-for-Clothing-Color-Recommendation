import React from "react";
import skinToneLogo from "../assets/skintonelogo.png";
import { Sparkles } from "lucide-react";

const Header = ({ activePage, onNavigate }) => {
  return (
    <div className="fixed top-6 inset-x-0 z-50 flex justify-center px-6 pointer-events-none animate-slide-down">
      <div className="w-full max-w-5xl pointer-events-auto">
        <div className="flex items-center justify-between bg-white/80 backdrop-blur-2xl border border-slate-200 rounded-full px-6 py-3 shadow-xl">
          {/* Brand Area */}
          <div 
            className="flex items-center gap-4 cursor-pointer group pr-6 border-r border-slate-100"
            onClick={() => onNavigate('home')}
          >
            <div className="relative h-10 w-10 rounded-full bg-slate-50 border border-slate-200 p-2 group-hover:border-indigo-500/30 transition-all overflow-hidden">
               <img
                src={skinToneLogo}
                alt="Logo"
                className="h-full w-full object-contain"
              />
            </div>
            <div className="hidden sm:block">
              <span className="text-xs font-black text-slate-900 tracking-[0.1em] uppercase">
                SkinTone<span className="text-indigo-600">AI</span>
              </span>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex items-center gap-8 md:gap-12">
            <button 
              onClick={() => onNavigate('home')}
              className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${
                activePage === 'home' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Intelligence
            </button>
            <button 
              onClick={() => onNavigate('app')}
              className={`text-[10px] font-black uppercase tracking-[0.2em] transition-all ${
                activePage === 'app' ? 'text-indigo-600' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Scanner
            </button>
            <button 
              className="text-[10px] font-black text-slate-400 hover:text-slate-900 uppercase tracking-[0.2em] transition-all hidden md:block"
            >
              Telemetry
            </button>
          </nav>

          {/* Action Button */}
          <div className="flex items-center gap-4 pl-6 border-l border-slate-100">
            <button
              onClick={() => onNavigate('app')}
              className="group relative flex items-center gap-2 overflow-hidden rounded-full bg-slate-900 px-6 py-2.5 text-[10px] font-black uppercase tracking-[0.15em] text-white transition-all hover:bg-slate-800 hover:scale-105 active:scale-95 shadow-xl"
            >
              <Sparkles size={14} className="text-indigo-400" />
              <span className="hidden sm:inline">Launch Engine</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Header;
