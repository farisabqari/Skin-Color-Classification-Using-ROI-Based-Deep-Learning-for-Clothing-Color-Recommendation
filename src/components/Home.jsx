import React from "react";
import { Sparkles, Zap, Shield, Target, ArrowRight } from "lucide-react";

const FeatureCard = ({ icon: Icon, title, description, className }) => (
    <div className={`group relative overflow-hidden rounded-[2.5rem] border border-slate-100 bg-white p-8 transition-all duration-500 hover:border-indigo-100 hover:shadow-xl ${className}`}>
        <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-indigo-500/5 blur-3xl transition-all duration-500 group-hover:bg-indigo-500/10" />
        <div className="relative z-10">
            <div className="mb-6 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-50 text-indigo-600 border border-slate-100 transition-all duration-500 group-hover:scale-110 group-hover:bg-indigo-600 group-hover:text-white">
                <Icon size={28} />
            </div>
            <h3 className="mb-3 text-xl font-extrabold text-slate-900 tracking-tight">{title}</h3>
            <p className="text-sm leading-relaxed text-slate-500 font-medium">{description}</p>
        </div>
    </div>
);

const Home = ({ onStart }) => {
    const [displayText, setDisplayText] = React.useState("");
    const fullText = "Personal Styling.";

    React.useEffect(() => {
        let index = 0;
        let typingInterval;

        const startTyping = () => {
            index = 0;
            setDisplayText("");
            clearInterval(typingInterval);

            typingInterval = setInterval(() => {
                setDisplayText(fullText.slice(0, index));
                index++;
                if (index > fullText.length) clearInterval(typingInterval);
            }, 70);
        };

        startTyping();
        const loopInterval = setInterval(startTyping, 5000);

        return () => {
            clearInterval(typingInterval);
            clearInterval(loopInterval);
        };
    }, []);

    return (
        <div className="relative overflow-hidden pt-48 pb-40 min-h-screen">
            {/* High-Tech Background Elements */}
            <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
                <div className="absolute inset-0 bg-grid-tech opacity-20" />
                <div className="absolute -top-[10%] -left-[10%] h-[1000px] w-[1000px] rounded-full bg-indigo-500/10 blur-[120px] animate-float" />
                <div className="absolute top-[10%] -right-[20%] h-[900px] w-[900px] rounded-full bg-purple-500/10 blur-[130px] animate-float" style={{ animationDelay: '-2s' }} />
                <div className="absolute bottom-[-10%] left-[10%] h-[1100px] w-[1100px] rounded-full bg-rose-500/10 blur-[150px] animate-float" style={{ animationDelay: '-4s' }} />
            </div>

            <div className="mx-auto max-w-6xl px-4 sm:px-6">
                {/* Hero Section */}
                <div className="relative text-center animate-reveal">
                    {/* Scanning Line Effect */}
                    <div className="absolute -inset-x-20 top-0 h-px bg-gradient-to-r from-transparent via-blue-500 to-transparent opacity-30 animate-scan pointer-events-none z-20" />

                    <div className="inline-flex items-center gap-2 rounded-full bg-indigo-50 border border-indigo-100 px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-indigo-600 mb-8 animate-bounce-subtle">
                        <Sparkles size={12} />
                        Next-Gen Color Intelligence
                    </div>

                    <h1 className="mx-auto max-w-4xl text-5xl font-black tracking-tighter text-slate-900 sm:text-7xl lg:text-8xl leading-[0.9] min-h-[1.8em]">
                        The Future of <span className="text-gradient-primary">{displayText}<span className="animate-pulse border-r-4 border-blue-500 ml-1" /></span>
                    </h1>

                    <p className="mx-auto mt-10 max-w-2xl text-lg sm:text-xl font-medium leading-relaxed text-slate-500">
                        Harness the power of neural face detection to discover your perfect chromatic match.
                        Professional analysis meets virtual try-on technology.
                    </p>

                    <div className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-6">
                        <button
                            onClick={onStart}
                            className="group relative flex items-center gap-3 overflow-hidden rounded-2xl bg-slate-900 px-10 py-5 text-sm font-black uppercase tracking-widest text-white transition-all hover:bg-slate-800 hover:scale-105 active:scale-95 shadow-xl"
                        >
                            <span className="relative z-10">Initialize Scanner</span>
                            <ArrowRight size={18} className="relative z-10 transition-transform group-hover:translate-x-1" />
                        </button>

                        <button className="flex items-center gap-3 rounded-2xl bg-white border border-slate-200 px-10 py-5 text-sm font-black uppercase tracking-widest text-slate-900 transition-all hover:bg-slate-50">
                            View Methodology
                        </button>
                    </div>
                </div>

                {/* Bento Grid Features */}
                <div className="mt-32 grid grid-cols-1 gap-6 md:grid-cols-12 md:grid-rows-2">
                    <FeatureCard
                        className="md:col-span-8 md:row-span-1 animate-reveal"
                        style={{ animationDelay: '0.1s' }}
                        icon={Target}
                        title="Neural Precision Detection"
                        description="Our advanced YOLOv8-powered engine identifies facial features with sub-millimeter accuracy for the most reliable skin tone data possible."
                    />
                    <FeatureCard
                        className="md:col-span-4 md:row-span-1 animate-reveal"
                        style={{ animationDelay: '0.2s' }}
                        icon={Zap}
                        title="Real-time Processing"
                        description="Instantaneous results through optimized tensor workflows."
                    />
                    <FeatureCard
                        className="md:col-span-4 md:row-span-1 animate-reveal"
                        style={{ animationDelay: '0.3s' }}
                        icon={Shield}
                        title="Enterprise Security"
                        description="Your biometric data is processed locally and never stored on external servers."
                    />
                    <FeatureCard
                        className="md:col-span-8 md:row-span-1 animate-reveal"
                        style={{ animationDelay: '0.4s' }}
                        icon={Sparkles}
                        title="Virtual Try-On Engine"
                        description="Simulate hundreds of color combinations instantly with our intelligent chromatic mapping system."
                    />
                </div>
            </div>
        </div>
    );
};

export default Home;
