import React from 'react';
import { Sparkles, ArrowRight, Shield, Globe, Clock, Coins, HelpCircle, MessageSquare } from 'lucide-react';
import { INDIAN_LANGUAGES } from '../types';

interface HomeModeProps {
  onNavigate: (tab: 'home' | 'translate' | 'live' | 'assistant') => void;
}

export default function HomeMode({ onNavigate }: HomeModeProps) {
  
  const handleScrollToFeatures = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('features-section');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div id="home-landing-page" className="w-full">
      
      {/* HERO SECTION - MATCHES IMAGE 1 */}
      <section id="hero" className="text-center pt-10 pb-16 px-4 max-w-5xl mx-auto">
        
        {/* HackIndia Tag - MATCHES IMAGE 1 */}
        <div id="hackindia-tag-container" className="inline-flex items-center gap-2 px-4 py-1.5 bg-[#138808]/10 text-[#138808] border border-[#138808]/20 rounded-full font-bold text-xs md:text-sm animate-fade-in hover:scale-105 transition-all duration-300">
          <span>🇮🇳</span>
          <span className="font-display">HackIndia AI Agents Hackathon 2026</span>
        </div>

        {/* Brand Display Title - MATCHES IMAGE 1 */}
        <h1 id="hero-display-title" className="text-5xl md:text-7xl font-display font-black tracking-tight text-slate-900 mt-8 leading-tight">
          Bharat<span className="text-forest">Bridge</span> <span className="text-saffron">AI</span>
        </h1>

        {/* Subtitle - MATCHES IMAGE 1 */}
        <h2 id="hero-subtitle" className="text-xl md:text-2xl font-display font-bold text-slate-800 tracking-tight mt-6">
          Breaking Language Barriers Across India
        </h2>

        {/* Description Text - MATCHES IMAGE 1 */}
        <p id="hero-description" className="text-sm md:text-base text-slate-500 leading-relaxed max-w-2xl mx-auto mt-4 font-semibold">
          Real-time AI translation across Indian languages — from widely spoken 
          Hindi to low-resource Bhojpuri and Maithili. No account needed.
        </p>

        {/* Action Buttons - MATCHES IMAGE 1 */}
        <div id="hero-action-buttons" className="flex flex-wrap items-center justify-center gap-4 mt-8">
          <button
            id="hero-start-translating-btn"
            onClick={() => onNavigate('translate')}
            className="px-8 py-3 bg-saffron text-white font-bold text-sm md:text-base rounded-full shadow-[0_4px_14px_rgba(255,153,51,0.3)] hover:scale-102 hover:opacity-95 active:scale-98 transition-all cursor-pointer"
          >
            Start Translating
          </button>
          
          <button
            id="hero-learn-more-btn"
            onClick={handleScrollToFeatures}
            className="px-8 py-3 bg-transparent text-forest border border-forest hover:bg-forest/5 font-bold text-sm md:text-base rounded-full hover:scale-102 active:scale-98 transition-all cursor-pointer"
          >
            Learn more
          </button>
        </div>

      </section>

      {/* STATISTICS PANEL - MATCHES IMAGE 1 */}
      <section id="stats" className="border-y border-slate-200/50 bg-white/40 py-8 px-6">
        <div id="stats-grid" className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
          
          <div id="stat-lang-box" className="space-y-1">
            <h4 id="stat-lang-val" className="text-3xl md:text-4xl font-display font-black text-saffron">6+</h4>
            <p id="stat-lang-lbl" className="text-xs text-slate-500 uppercase tracking-widest font-black">Languages</p>
          </div>

          <div id="stat-acc-box" className="space-y-1">
            <h4 id="stat-acc-val" className="text-3xl md:text-4xl font-display font-black text-forest">95%</h4>
            <p id="stat-acc-lbl" className="text-xs text-slate-500 uppercase tracking-widest font-black">Accuracy</p>
          </div>

          <div id="stat-resp-box" className="space-y-1">
            <h4 id="stat-resp-val" className="text-3xl md:text-4xl font-display font-black text-navy">&lt; 5s</h4>
            <p id="stat-resp-lbl" className="text-xs text-slate-500 uppercase tracking-widest font-black">Response Time</p>
          </div>

          <div id="stat-free-box" className="space-y-1">
            <h4 id="stat-free-val" className="text-3xl md:text-4xl font-display font-black text-teal-600">Free</h4>
            <p id="stat-free-lbl" className="text-xs text-slate-500 uppercase tracking-widest font-black">No Sign-up</p>
          </div>

        </div>
      </section>

      {/* FEATURES SECTION - MATCHES IMAGE 4 */}
      <section id="features-section" className="py-20 px-4 max-w-6xl mx-auto text-center scroll-mt-6">
        
        {/* Features Pill Info */}
        <div id="features-pill" className="inline-flex px-3 py-1 bg-amber-50 text-saffron border border-amber-200/40 rounded-lg text-[10px] font-black uppercase tracking-widest mb-4">
          FEATURES
        </div>

        {/* Feature Display Title */}
        <h3 id="features-main-title" className="text-3xl md:text-4xl font-display font-extrabold text-slate-900 tracking-tight">
          Built for every Indian
        </h3>

        {/* Feature Cards Grid layout - MATCHES IMAGE 4 ROW */}
        <div id="features-cards-grid" className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12 text-left items-stretch">
          
          {/* Card 1: Instant Text Translation */}
          <div id="feat-card-text" className="bg-white border border-slate-200/50 rounded-2xl p-6 shadow-xs flex flex-col justify-start hover:border-saffron/40 transition-all duration-300">
            <div className="w-10 h-10 bg-amber-50 text-saffron rounded-lg flex items-center justify-center mb-6">
              <Globe className="w-5 h-5 text-saffron" />
            </div>
            <h4 className="text-base font-extrabold text-slate-900 mb-2">Instant Text Translation</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Translate written content across 6 Indian languages with high accuracy powered by Gemini AI — Google's high intelligence multilingual translation model.
            </p>
          </div>

          {/* Card 2: Real-Time Speed */}
          <div id="feat-card-speed" className="bg-white border border-slate-200/50 rounded-2xl p-6 shadow-xs flex flex-col justify-start hover:border-forest/40 transition-all duration-300">
            <div className="w-10 h-10 bg-emerald-50 text-forest rounded-lg flex items-center justify-center mb-6">
              <Clock className="w-5 h-5 text-forest" />
            </div>
            <h4 className="text-base font-extrabold text-slate-900 mb-2">Real-Time Speed</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Get translations in seconds. Optimised for low latency using a quantised model on GPU infrastructure.
            </p>
          </div>

          {/* Card 3: Low-Resource Language Support */}
          <div id="feat-card-low-res" className="bg-white border border-slate-200/50 rounded-2xl p-6 shadow-xs flex flex-col justify-start hover:border-navy/40 transition-all duration-300">
            <div className="w-10 h-10 bg-sky-50 text-navy rounded-lg flex items-center justify-center mb-6">
              <Shield className="w-5 h-5 text-navy" />
            </div>
            <h4 className="text-base font-extrabold text-slate-900 mb-2">Low-Resource Language Support</h4>
            <p className="text-xs text-slate-500 leading-relaxed font-semibold">
              Specialised support for underrepresented languages like Bhojpuri and Maithili — communities often left behind.
            </p>
          </div>

        </div>

      </section>

      {/* LANGUAGES PILLS CAROUSEL - MATCHES IMAGE 5 */}
      <section id="languages" className="py-12 border-t border-slate-200/50 text-center px-4 max-w-5xl mx-auto">
        
        {/* Languages Pill */}
        <div id="languages-pill" className="inline-flex px-3 py-1 bg-sky-50 text-navy border border-sky-200/40 rounded-lg text-[10px] font-black uppercase tracking-widest mb-4">
          LANGUAGES
        </div>

        {/* Speak native tongue title */}
        <h3 id="languages-main-title" className="text-3xl md:text-3xl font-display font-extrabold text-slate-900 tracking-tight">
          Speak your mother tongue
        </h3>
        
        <p id="languages-subtitle" className="text-xs md:text-sm text-slate-500 leading-relaxed mt-2 font-semibold">
          From widely spoken to low-resource languages — every voice deserves to be heard.
        </p>

        {/* 6 Elegant Language circular flag pills - MATCHES IMAGE 5 ROW */}
        <div id="home-languages-row" className="flex flex-wrap justify-center gap-3 mt-8">
          {INDIAN_LANGUAGES.map((lang) => (
            <div
              key={`home-lang-${lang.code}`}
              id={`home-lang-${lang.code}`}
              className="inline-flex items-center gap-2.5 px-4 py-2 bg-white border border-slate-200 rounded-full text-slate-700 font-bold text-xs md:text-sm shadow-2xs hover:border-slate-300 transition-all hover:scale-102 cursor-default"
            >
              <span className="w-6 h-6 bg-slate-50 text-navy font-black text-xs font-display flex items-center justify-center rounded-full border border-slate-100">
                {lang.flag}
              </span>
              <span className="text-slate-800 text-sm font-semibold">{lang.name}</span>
            </div>
          ))}
        </div>

      </section>

      {/* FINAL CTA SPLENDID DEEP SLEEVED BLOCK - MATCHES IMAGE 5 CTA BLUE BANNER */}
      <section id="bridge-cta-banner" className="bg-[#0F172A] text-white rounded-3xl p-10 md:p-14 mx-4 md:mx-6 my-12 shadow-md max-w-5xl md:mx-auto relative overflow-hidden">
        
        {/* Subtle glowing accents */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-saffron/10 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-forest/5 rounded-full blur-3xl"></div>

        <div id="cta-inner" className="relative z-10 text-center max-w-2xl mx-auto space-y-6">
          <h3 id="cta-headline" className="text-3xl md:text-4xl font-display font-extrabold leading-tight tracking-tight">
            Ready to bridge the language gap?
          </h3>
          <p id="cta-subtext" className="text-xs md:text-sm text-slate-350 font-medium">
            Try BharatBridge AI — completely free, no account required.
          </p>

          <div id="cta-buttons-row" className="flex flex-wrap justify-center items-center gap-4 pt-4">
            
            <button
              id="cta-start-translate-btn"
              onClick={() => onNavigate('translate')}
              className="px-6 py-3 bg-white text-slate-950 font-bold hover:bg-slate-100 text-xs md:text-sm rounded-full transition-all flex items-center gap-2 cursor-pointer shadow-sm hover:scale-102"
            >
              <span>Start Translating</span>
              <ArrowRight className="w-4 h-4 text-slate-900" />
            </button>

            <button
              id="cta-open-assistant-btn"
              onClick={() => onNavigate('assistant')}
              className="px-6 py-3 bg-transparent hover:bg-white/5 border border-slate-600 hover:border-slate-400 text-white font-bold text-xs md:text-sm rounded-full transition-all flex items-center gap-2 cursor-pointer hover:scale-102"
            >
              <MessageSquare className="w-4 h-4 text-[#FF9933]" />
              <span>Open Assistant</span>
            </button>

          </div>
        </div>

      </section>

    </div>
  );
}
