import React, { useState } from "react";
import Header from "./components/Header";
import Footer from "./components/Footer";
import Home from "./components/Home";
import WebcamView from "./components/WebcamView";
import UploadView from "./components/UploadView";
import LoadingState from "./components/LoadingState";
import ResultsSection from "./components/ResultsSection";
import { Camera, Image as ImageIcon, AlertTriangle, X, Sparkles, Activity } from "lucide-react";

const TabButton = ({ active, onClick, icon, title, desc }) => {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "group w-full sm:w-auto text-left transition-all duration-500",
        "rounded-[2rem] px-6 py-5",
        active
          ? "bg-white border border-indigo-100 shadow-[0_20px_40px_rgba(0,0,0,0.05)]"
          : "bg-slate-50/50 border border-slate-100 hover:bg-white hover:border-slate-200 hover:shadow-lg",
      ].join(" ")}
    >
      <div className="flex items-start gap-4">
        <div
          className={[
            "mt-1 flex h-12 w-12 items-center justify-center rounded-2xl transition-all duration-500",
            active
              ? "bg-slate-900 text-white shadow-lg"
              : "bg-white text-slate-400 border border-slate-100 group-hover:text-indigo-600 group-hover:border-indigo-100",
          ].join(" ")}
        >
          {icon}
        </div>

        <div className="min-w-0">
          <div className={`text-base font-bold tracking-tight transition-colors ${active ? "text-slate-900" : "text-slate-500 group-hover:text-slate-900"}`}>{title}</div>
          <div className="mt-1 text-xs text-slate-400 font-medium leading-relaxed">
            {desc}
          </div>
        </div>

        {active && (
          <div className="ml-auto hidden sm:flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-indigo-600 border border-indigo-100">
            <Activity size={10} className="animate-pulse" />
            Ready
          </div>
        )}
      </div>
    </button>
  );
};

function App() {
  const [currentPage, setCurrentPage] = useState("home"); // 'home' | 'app'
  const [activeTab, setActiveTab] = useState("webcam");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);
  const [currentImage, setCurrentImage] = useState(null);

  const handleAnalyze = async (imageData) => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("http://127.0.0.1:5001/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: imageData }),
      });

      const data = await response.json();

      if (data.error) {
        setError(data.message || data.error);
      } else if (data.success && data.results && data.results.length > 0) {
        setResults({ ...data, original_image: imageData });
      } else {
        setError("Wajah tidak terdeteksi. Pastikan Anda mengunggah foto wajah orang yang jelas.");
      }
    } catch (err) {
      console.error(err);
      setError("Neural engine unreachable. Verify background server status.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleTryOn = async (colorHex) => {
    if (!currentImage) return null;

    const faceId = results?.results?.[0]?.face_id;

    try {
      const response = await fetch("http://127.0.0.1:5001/api/tryon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          image_base64: currentImage,
          target_hex: colorHex,
          face_id: faceId,
          intensity: 0.65,
        }),
      });

      const data = await response.json();
      if (data.success) {
        return {
          tryon_image: data.tryon_image,
          debug_overlay: data.debug_mask_overlay,
        };
      }
    } catch (e) {
      console.error(e);
    }

    return null;
  };

  const resetAnalysis = () => {
    setResults(null);
    setCurrentImage(null);
    setError(null);
  };

  const onCaptureAndAnalyze = (img) => {
    setCurrentImage(img);
    handleAnalyze(img);
  };

  return (
    <div className="min-h-screen bg-[#ffffff] text-slate-900 antialiased selection:bg-indigo-100 selection:text-indigo-900">
      <Header
        activePage={currentPage}
        onNavigate={setCurrentPage}
      />

      {currentPage === "home" ? (
        <Home onStart={() => setCurrentPage("app")} />
      ) : (
        <main className="mx-auto w-full max-w-6xl px-4 sm:px-6 pt-32 pb-12 lg:pt-40 lg:pb-20">
          {!results && !isLoading && (
            <div className="mx-auto max-w-3xl text-center mb-16 animate-slide-up">
              <div className="inline-flex items-center gap-2 rounded-full bg-white/5 border border-white/10 px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-400 mb-8">
                <Sparkles size={12} />
                Scanner Initialization
              </div>
              <h2 className="text-4xl sm:text-5xl font-black tracking-tighter text-slate-900 mb-6">
                Ready for <span className="text-gradient-primary">Discovery?</span>
              </h2>
              <p className="text-lg text-slate-400 font-medium max-w-xl mx-auto leading-relaxed">
                Choose your input vector below to engage our neural analysis engine.
              </p>
            </div>
          )}

          {!results && !isLoading && (
            <div className="flex justify-center animate-slide-up" style={{ animationDelay: '0.1s' }}>
              <div className="w-full max-w-3xl">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <TabButton
                    active={activeTab === "webcam"}
                    onClick={() => setActiveTab("webcam")}
                    icon={<Camera size={24} />}
                    title="Live Neural Scan"
                    desc="Initialize real-time biometric analysis via webcam."
                  />

                  <TabButton
                    active={activeTab === "upload"}
                    onClick={() => setActiveTab("upload")}
                    icon={<ImageIcon size={24} />}
                    title="Data Upload"
                    desc="Process high-fidelity image data from local storage."
                  />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="mx-auto mt-12 max-w-2xl animate-slide-up">
              <div className="rounded-[2.5rem] border border-rose-100 bg-rose-50/50 p-8 backdrop-blur-3xl text-center shadow-lg">
                <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-100 text-rose-500 border border-rose-200 mx-auto shadow-sm">
                  <AlertTriangle size={32} />
                </div>

                <h3 className="text-xl font-bold text-slate-900 mb-3">Analisis Gagal</h3>

                <p className="text-slate-600 font-medium mb-8 leading-relaxed">
                  Maaf, ini bukan gambar muka atau orang tidak terdeteksi. Pastikan foto tidak <span className="text-rose-500 font-bold">buram</span>, pencahayaan cukup, dan wajah terlihat jelas.
                </p>

                <div className="flex flex-col sm:flex-row items-center gap-4 justify-center">
                  <button
                    onClick={resetAnalysis}
                    className="flex items-center gap-3 rounded-2xl bg-slate-900 px-8 py-4 text-xs font-black uppercase tracking-widest text-white hover:bg-slate-800 hover:scale-105 active:scale-95 transition-all shadow-xl"
                  >
                    <Camera size={16} />
                    Analisis Ulang
                  </button>

                  <button
                    onClick={() => setError(null)}
                    className="text-xs font-bold text-slate-400 hover:text-slate-900 transition-colors"
                  >
                    Tutup Notifikasi
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="mt-12">
            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <LoadingState />
              </div>
            ) : results ? (
              <ResultsSection
                results={results}
                onTryOn={handleTryOn}
                onReset={resetAnalysis}
              />
            ) : (
              <div className="mx-auto max-w-4xl">
                {activeTab === "webcam" && (
                  <WebcamView onCapture={onCaptureAndAnalyze} />
                )}
                {activeTab === "upload" && (
                  <UploadView onUpload={onCaptureAndAnalyze} />
                )}
              </div>
            )}
          </div>
        </main>
      )}

      <Footer onNavigate={setCurrentPage} />
    </div>
  );
}

export default App;
