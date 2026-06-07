import React, { useState } from 'react';
import { 
  Sparkles, MessageSquare, Volume2, AppWindow, AlertCircle, RefreshCw, HelpCircle, Layers, Globe
} from 'lucide-react';
import HomeMode from './HomeMode';
import TranslateMode from './TranslateMode';
import DuoMode from './DuoMode';
import CompanionMode from './CompanionMode';

export default function SpeechBridge() {
  const [activeTab, setActiveTab] = useState<'home' | 'translate' | 'live' | 'assistant'>('home');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  const clearError = () => {
    setRecognitionError(null);
  };

  const navTo = (tab: 'home' | 'translate' | 'live' | 'assistant') => {
    setActiveTab(tab);
    clearError();
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-2 md:px-4 py-4 md:py-6">
      
      {/* HEADER NAVBAR - HIGH FIDELITY REPLICA OF IMAGES */}
      <nav id="global-navbar" className="flex flex-col lg:flex-row items-center justify-between px-6 md:px-8 py-4 bg-white border border-slate-200/50 rounded-2xl mb-8 shadow-xs gap-4 animate-fade-in">
        
        {/* Logo and Brand Title with Character Capsule */}
        <div id="nav-brand" className="flex items-center gap-2.5 cursor-pointer" onClick={() => navTo('home')}>
          <div className="w-8 h-8 bg-[#FF9933] rounded-lg rotate-12 flex items-center justify-center text-white font-extrabold text-base select-none shadow-xs">
            ब
          </div>
          <span className="text-xl md:text-2xl font-display font-black tracking-tight text-slate-800">
            Bharat<span className="text-forest">Bridge</span> <span className="text-saffron font-medium">AI</span>
          </span>
        </div>
        
        {/* Core Navigation Links */}
        <div id="nav-items" className="flex items-center gap-1 md:gap-2">
          <button
            id="nav-link-home"
            onClick={() => navTo('home')}
            className={`px-4 py-1.5 font-bold transition-all text-xs md:text-sm cursor-pointer rounded-full ${
              activeTab === 'home'
                ? 'bg-[#FF9933]/10 text-saffron'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Home
          </button>
          
          <button
            id="nav-link-translate"
            onClick={() => navTo('translate')}
            className={`px-4 py-1.5 font-bold transition-all text-xs md:text-sm cursor-pointer rounded-full ${
              activeTab === 'translate'
                ? 'bg-[#FF9933]/10 text-saffron'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Translate
          </button>
          
          <button
            id="nav-link-live"
            onClick={() => navTo('live')}
            className={`px-4 py-1.5 font-bold transition-all text-xs md:text-sm cursor-pointer rounded-full ${
              activeTab === 'live'
                ? 'bg-[#FF9933]/10 text-saffron'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Live
          </button>
          
          <button
            id="nav-link-assistant"
            onClick={() => navTo('assistant')}
            className={`px-4 py-1.5 font-bold transition-all text-xs md:text-sm cursor-pointer rounded-full ${
              activeTab === 'assistant'
                ? 'bg-[#FF9933]/10 text-saffron'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            Assistant
          </button>
        </div>

        {/* Global CTA Actions in Header */}
        <div id="nav-cta-actions" className="flex items-center gap-3">
          <button
            id="nav-action-translate"
            onClick={() => navTo('translate')}
            className="px-4 py-2 bg-saffron hover:bg-saffron/90 text-white font-bold text-xs md:text-sm rounded-full transition-all cursor-pointer shadow-2xs"
          >
            Start Translating
          </button>
          
          <button
            id="nav-action-assistant"
            onClick={() => navTo('assistant')}
            className="px-4 py-2 bg-white border border-[#FF9933] text-saffron hover:bg-[#FF9933]/5 font-bold text-xs md:text-sm rounded-full transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Open Assistant</span>
          </button>
        </div>

      </nav>

      {/* GLOBAL OPTIONS BAR (Only visible on application workspace tabs, hidden on home tab for clean landing) */}
      {activeTab !== 'home' && (
        <div id="global-status-panel" className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200/45 p-3.5 rounded-2xl shadow-2xs animate-fade-in">
          <div className="flex items-center gap-3">
            <div className="relative flex h-2.5 w-2.5">
              <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
              <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
            </div>
            <span className="font-mono text-[10px] text-slate-500 font-extrabold tracking-widest uppercase">
              STATUS: {statusText}
            </span>
            {isTranslating && (
              <RefreshCw className="w-3.5 h-3.5 text-[#000080] animate-spin" />
            )}
          </div>

          {/* Quick toggle settings for live conversation playbacks */}
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 text-xs font-bold text-slate-500 cursor-pointer select-none">
              <input 
                type="checkbox" 
                checked={autoSpeak} 
                onChange={(e) => setAutoSpeak(e.target.checked)}
                className="rounded border-slate-300 text-[#FF9933] focus:ring-[#FF9933] w-3.5 h-3.5 cursor-pointer accent-saffron"
              />
              <Volume2 className="w-4 h-4 text-slate-400" />
              <span>Voice Playback</span>
            </label>
          </div>
        </div>
      )}

      {/* AUDIO CAPTURE HARDWARE EXCEPTIONS & TIPS */}
      {recognitionError && (
        <div className="mb-6 bg-amber-50 border-l-4 border-[#FF9933] p-4 rounded-r-2xl relative animate-fade-in">
          <button 
            onClick={clearError}
            className="absolute top-2.5 right-3 text-amber-900 font-bold text-base hover:text-amber-950 font-mono cursor-pointer"
            title="Dismiss Alert"
          >
            &times;
          </button>
          <div className="flex items-start gap-3 pr-6">
            <AlertCircle className="w-5 h-5 text-[#FF9933] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-xs md:text-sm font-bold text-amber-950">Audio Hardware Configuration Alert</p>
              <p className="text-[11px] text-amber-800 mt-1 leading-relaxed">{recognitionError}</p>
              <div className="mt-2.5 text-xs">
                <a 
                  href={window.location.href} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 font-bold text-amber-900 underline hover:text-amber-950"
                >
                  <AppWindow className="w-3.5 h-3.5" />
                  Run app in a standalone tab (Bypasses container iframe limits)
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* DYNAMIC COMPONENT PANEL CANVAS */}
      <div id="tab-canvas" className="min-h-[500px]">
        {activeTab === 'home' && (
          <HomeMode onNavigate={navTo} />
        )}

        {activeTab === 'translate' && (
          <TranslateMode />
        )}

        {activeTab === 'live' && (
          <DuoMode 
            autoSpeak={autoSpeak}
            onSetStatus={setStatusText}
            onSetTranslating={setIsTranslating}
            onSetError={setRecognitionError}
          />
        )}

        {activeTab === 'assistant' && (
          <CompanionMode 
            autoSpeak={autoSpeak}
            onSetStatus={setStatusText}
            onSetTranslating={setIsTranslating}
            onSetError={setRecognitionError}
          />
        )}
      </div>

    </div>
  );
}
