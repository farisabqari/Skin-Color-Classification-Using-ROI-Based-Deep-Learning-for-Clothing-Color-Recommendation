import React from "react";

const Palette = ({ title, icon, colors, onSelect, selectedHex, type }) => {
  if (!colors || colors.length === 0) return null;

  return (
    <div className={`rounded-[2.5rem] border p-8 transition-all duration-500 bg-white ${
      type === 'good' ? 'border-emerald-100 hover:border-emerald-200 shadow-[0_20px_50px_rgba(16,185,129,0.05)]' : 'border-rose-100 hover:border-rose-200 shadow-[0_20px_50px_rgba(244,63,94,0.05)]'
    }`}>
      <div className="flex items-center justify-between mb-10">
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-xl border ${
            type === 'good' ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-rose-50 border-rose-100 text-rose-600'
          }`}>
            {icon}
          </div>
          <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.25em]">{title}</h4>
        </div>
        <div className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
           {colors.length} Variants
        </div>
      </div>

      <div className="grid grid-cols-4 sm:grid-cols-5 gap-6">
        {colors.map((color, idx) => {
          const isActive = selectedHex === color.hex;
          return (
            <button
              key={`${color.hex}-${idx}`}
              type="button"
              onClick={() => onSelect(color)}
              className="group relative flex flex-col items-center gap-3 focus:outline-none"
              title={`${color.name} (${color.hex})`}
            >
              <div className="relative">
                {isActive && (
                  <div className={`absolute inset-[-6px] rounded-2xl animate-pulse ${
                    type === 'good' ? 'bg-emerald-500/10' : 'bg-rose-500/10'
                  }`} />
                )}
                <div
                  className={`relative w-12 h-12 rounded-xl border-2 transition-all duration-500 group-hover:scale-110 group-active:scale-95 ${
                    isActive 
                      ? "border-slate-900 shadow-xl" 
                      : "border-white shadow-sm group-hover:border-slate-200"
                  }`}
                  style={{ background: color.hex }}
                >
                   {isActive && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/5 backdrop-blur-[1px]">
                         <div className="w-1.5 h-1.5 bg-white rounded-full shadow-[0_0_8px_white]" />
                      </div>
                   )}
                </div>
              </div>
              <span className={`text-[8px] font-black uppercase tracking-[0.1em] transition-colors duration-300 ${isActive ? "text-slate-900" : "text-slate-400 group-hover:text-slate-600"}`}>
                {color.name.length > 8 ? color.name.split(' ')[0] : color.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default Palette;
