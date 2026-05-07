import React from "react";
import { Mail, ShieldCheck, FileText, Github, Linkedin, Globe, ExternalLink } from "lucide-react";
import skinToneLogo from "../assets/skintonelogo.png";

const FooterLink = ({ href, children, icon }) => (
  <a
    href={href}
    className="group flex items-center gap-3 text-[12px] font-bold text-slate-500 hover:text-indigo-600 transition-all duration-300"
  >
    {icon && <span className="text-slate-300 group-hover:text-indigo-600 transition-colors">{icon}</span>}
    <span className="uppercase tracking-[0.1em]">{children}</span>
  </a>
);

const Footer = () => {
  return (
    <footer className="mt-32 border-t border-slate-100 bg-slate-50/50 overflow-hidden pb-32">
      <div className="mx-auto max-w-7xl px-6">
        <div className="py-24">
          <div className="grid grid-cols-1 gap-16 lg:grid-cols-12">
            {/* Brand Intelligence */}
            <div className="lg:col-span-5 space-y-10">
              <div className="space-y-6">
                <div className="flex items-center gap-5">
                   <div className="h-12 w-12 rounded-2xl bg-white border border-slate-200 p-2.5 shadow-sm">
                      <img
                        src={skinToneLogo}
                        alt="Logo"
                        className="h-full w-full object-contain"
                      />
                   </div>
                   <div>
                      <h4 className="text-xl font-black text-slate-900 tracking-tight uppercase">SkinTone<span className="text-indigo-600">AI</span></h4>
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.3em]">Neural Precision Engine</p>
                   </div>
                </div>
                
                <p className="max-w-md text-[14px] leading-relaxed text-slate-500 font-medium">
                  Defining the future of <span className="text-slate-900 font-bold">biometric fashion intelligence</span>. 
                  Leveraging computer vision to harmonize personal identity with chromatic science.
                </p>
              </div>

              <div className="flex items-center gap-4">
                 <a href="#" className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"><Github size={18} /></a>
                 <a href="#" className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"><Linkedin size={18} /></a>
                 <a href="#" className="h-10 w-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-slate-400 hover:text-indigo-600 hover:border-indigo-200 transition-all shadow-sm"><Globe size={18} /></a>
              </div>
            </div>

            {/* Structured Navigation */}
            <div className="lg:col-span-7 grid grid-cols-2 md:grid-cols-3 gap-12">
               <div className="space-y-8">
                  <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.4em]">Technology</h5>
                  <div className="space-y-5">
                     <FooterLink href="#">Core Engine</FooterLink>
                     <FooterLink href="#">YOLOv8 Logic</FooterLink>
                     <FooterLink href="#">Tensor Flow</FooterLink>
                     <FooterLink href="#">Research API</FooterLink>
                  </div>
               </div>

               <div className="space-y-8">
                  <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.4em]">Corporate</h5>
                  <div className="space-y-5">
                     <FooterLink href="#">Our Vision</FooterLink>
                     <FooterLink href="#">Contact Hub</FooterLink>
                     <FooterLink href="#">Media Kit</FooterLink>
                     <FooterLink href="#">Global Lab</FooterLink>
                  </div>
               </div>

               <div className="space-y-8 col-span-2 md:col-span-1">
                  <h5 className="text-[10px] font-black text-slate-900 uppercase tracking-[0.4em]">Governance</h5>
                  <div className="space-y-5">
                     <FooterLink href="#" icon={<ShieldCheck size={14} />}>Privacy Core</FooterLink>
                     <FooterLink href="#" icon={<FileText size={14} />}>Neural Terms</FooterLink>
                     <FooterLink href="#" icon={<Mail size={14} />}>Security</FooterLink>
                  </div>
               </div>
            </div>
          </div>

          {/* Infrastructure Status */}
          <div className="mt-24 pt-12 border-t border-slate-100 flex flex-col md:flex-row items-center justify-between gap-8">
             <div className="flex items-center gap-6">
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-3">
                   <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]" />
                   Production Environment
                </div>
                <div className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                   Latency: 24ms
                </div>
             </div>
             
             <div className="flex items-center gap-8">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">© 2026 Neural Lab Intelligence</p>
                <div className="flex items-center gap-2 text-[10px] font-black text-indigo-600 uppercase tracking-widest group cursor-pointer">
                   <span>System Documentation</span>
                   <ExternalLink size={12} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                </div>
             </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
