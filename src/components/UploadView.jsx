import React, { useState, useRef } from "react";
import { Upload, X, FileImage, Sparkles, Activity } from "lucide-react";

const UploadView = ({ onUpload }) => {
  const [dragActive, setDragActive] = useState(false);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processFile = (file) => {
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const handleReset = () => {
    setPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = () => {
    if (preview) {
      const base64Data = preview.split(",")[1];
      onUpload(base64Data);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl animate-fade-in">
      {!preview ? (
        <div
          className={`relative group flex flex-col items-center justify-center rounded-[3rem] border-2 border-dashed p-16 transition-all duration-500 overflow-hidden ${
            dragActive
              ? "border-indigo-600 bg-indigo-50"
              : "border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50 shadow-xl"
          }`}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          {/* Decorative element */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-500/5 to-transparent pointer-events-none" />
          
          <div className="relative mb-10 p-8 rounded-[2.5rem] bg-slate-50 border border-slate-100 text-indigo-600 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-700 shadow-sm">
            <Upload size={48} strokeWidth={1.5} />
          </div>

          <h3 className="text-2xl font-black tracking-tighter text-slate-900 mb-4 uppercase">
            Data <span className="text-indigo-600">Ingestion</span>
          </h3>
          <p className="text-center text-sm font-bold text-slate-400 uppercase tracking-widest max-w-xs leading-relaxed mb-10">
            Drag & drop high-fidelity image data or initialize local file system access.
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-3 rounded-2xl bg-slate-900 px-10 py-5 text-[10px] font-black uppercase tracking-widest text-white transition-all hover:scale-105 active:scale-95 shadow-xl"
          >
            <FileImage size={14} />
            Browse Files
          </button>

          <input
            ref={fileInputRef}
            type="file"
            className="hidden"
            accept="image/*"
            onChange={handleChange}
          />

          <div className="mt-12 flex items-center gap-4 text-[10px] font-bold text-slate-300 uppercase tracking-[0.2em]">
             <Sparkles size={12} />
             Optimized for JPG, PNG & HEIC
          </div>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-[3rem] border border-slate-100 bg-white p-10 shadow-2xl">
           <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-indigo-500/5 blur-[80px]" />
           
           <div className="flex flex-col md:flex-row gap-10 items-center">
              <div className="relative w-full md:w-1/2 aspect-square rounded-[2rem] overflow-hidden border border-slate-100 shadow-2xl group">
                <img src={preview} className="h-full w-full object-cover" alt="Preview" />
                <div className="absolute inset-0 bg-indigo-600/5 mix-blend-overlay" />
                <button
                  type="button"
                  onClick={handleReset}
                  className="absolute top-4 right-4 p-3 rounded-2xl bg-white/80 backdrop-blur-xl text-slate-900 border border-slate-200 hover:bg-rose-500 hover:text-white transition-all hover:scale-110 active:scale-90 shadow-lg"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 space-y-8 text-left">
                <div>
                   <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-indigo-600 mb-6 border border-indigo-100">
                      <Activity size={10} className="animate-pulse" />
                      Payload Prepared
                   </div>
                   <h3 className="text-3xl font-black tracking-tighter text-slate-900 mb-4 uppercase text-left">Capture Ready</h3>
                   <p className="text-sm font-medium text-slate-500 leading-relaxed text-left">
                     Image data verified and normalized. Engage the neural engine to begin skin tone analysis and chromatic mapping.
                   </p>
                </div>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="w-full group relative flex items-center justify-center gap-3 overflow-hidden rounded-2xl bg-slate-900 py-6 text-xs font-black uppercase tracking-widest text-white transition-all hover:scale-[1.02] active:scale-[0.98] shadow-xl"
                  >
                    <Sparkles size={16} />
                    Engage Neural Engine
                  </button>
                  
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full flex items-center justify-center gap-3 rounded-2xl bg-slate-50 border border-slate-100 py-6 text-xs font-black uppercase tracking-widest text-slate-400 transition-all hover:bg-slate-100 hover:text-slate-900"
                  >
                    Reset Capture
                  </button>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default UploadView;
