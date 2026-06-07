import React, { useState } from 'react';
import { 
  Sparkles, MessageCircle, Layers, HelpCircle, RefreshCw, Volume2, AppWindow, AlertCircle
} from 'lucide-react';
import CompanionMode from './CompanionMode';
import DuoMode from './DuoMode';
import OmniMode from './OmniMode';
import LearningGuides from './LearningGuides';

export default function SpeechBridge() {
  const [activeTab, setActiveTab] = useState<'companion' | 'duo' | 'omni' | 'guide'>('companion');
  const [autoSpeak, setAutoSpeak] = useState<boolean>(true);
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);

  // Clear current notification errors
  const clearError = () => {
    setRecognitionError(null);
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 py-8">
      
      {/* Top Banner Navigation Panel */}
      <nav className="flex flex-col lg:flex-row items-center justify-between px-8 py-5 bg-white border border-slate-200/50 rounded-2xl mb-8 shadow-xs gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FF9933] rounded-full flex items-center justify-center text-white font-bold text-xl shadow-[0_2px_8px_rgba(255,153,51,0.25)]">B</div>
          <span className="text-2xl font-black tracking-tighter">
            BHARAT<span className="text-[#000080]">BRIDGE</span> <span className="text-[#138808]">AI</span>
          </span>
        </div>
        
        <div className="flex flex-wrap items-center gap-4 justify-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse animate-duration-1000"></span>
            <span className="text-xs font-black uppercase tracking-widest text-slate-500">Live Speech Core</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200/60 rounded-lg">
            <span className="font-extrabold text-[10px] uppercase text-slate-400">Response</span>
            <span className="text-[#000080] font-black text-xs">98ms</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200/60 rounded-lg px-3 py-1">
            <span className="font-extrabold text-[10px] uppercase text-slate-400">Accuracy</span>
            <span className="font-black text-xs text-[#138808]">99.4%</span>
          </div>
        </div>
      </nav>

      {/* Global Status Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200/40 p-3.5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
            <span className={`relative inline-flex rounded-full h-3 w-3 ${isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
          </div>
          <span className="font-mono text-xs text-slate-700 font-bold tracking-wide uppercase">
            STATUS: {statusText}
          </span>
          {isTranslating && (
            <RefreshCw className="w-3.5 h-3.5 text-[#000080] animate-spin" />
          )}
        </div>

        {/* Global Options */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
            <input 
              type="checkbox" 
              checked={autoSpeak} 
              onChange={(e) => setAutoSpeak(e.target.checked)}
              className="rounded border-slate-300 text-[#FF9933] focus:ring-[#FF9933]"
            />
            <Volume2 className="w-4 h-4 text-slate-500" />
            <span>Auto Voice Playback</span>
          </label>
        </div>
      </div>

      {/* Microphone Alerts */}
      {recognitionError && (
        <div className="mb-6 bg-amber-50 border-l-4 border-[#FF9933] p-4 rounded-r-xl relative">
          <button 
            onClick={clearError}
            className="absolute top-2 right-3 text-amber-900 font-bold text-xs hover:text-amber-950 font-mono"
            title="Dismiss"
          >
            &times;
          </button>
          <div className="flex items-start gap-3 pr-6">
            <AlertCircle className="w-5 h-5 text-[#FF9933] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-bold text-amber-950">Audio Permission Alert</p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{recognitionError}</p>
              <div className="mt-2 text-xs">
                <a 
                  href={window.location.href} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-amber-900 underline hover:text-amber-950"
                >
                  <AppWindow className="w-3.5 h-3.5" />
                  Open in New Tab natively (Recommended for iframe sandboxing)
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Page Navigation Grid */}
      <div className="flex flex-wrap border-b border-gray-200 mb-6 gap-2">
        <button
          onClick={() => { setActiveTab('companion'); clearError(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'companion'
              ? 'border-[#000080] text-[#000080] bg-[#000080]/5'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-[#000080]" />
          <span>Interactive Companion</span>
          <span className="px-1.5 py-0.5 text-[9px] bg-[#000080] text-white rounded-full font-mono font-medium">Core AI</span>
        </button>

        <button
          onClick={() => { setActiveTab('duo'); clearError(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'duo'
              ? 'border-[#138808] text-[#138808] bg-[#138808]/5'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Layers className="w-4 h-4 text-[#138808]" />
          <span>Tabletop Duo Bridge</span>
        </button>

        <button
          onClick={() => { setActiveTab('omni'); clearError(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'omni'
              ? 'border-[#FF9933] text-[#FF9933] bg-[#FF9933]/5'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4 text-[#FF9933]" />
          <span>Omni Speech Classifier</span>
          <span className="px-1.5 py-0.5 text-[9px] bg-[#FF9933] text-white rounded-full font-mono font-medium">Detect</span>
        </button>

        <button
          onClick={() => { setActiveTab('guide'); clearError(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-bold border-b-2 transition-all cursor-pointer ${
            activeTab === 'guide'
              ? 'border-slate-800 text-slate-800 bg-slate-50'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <HelpCircle className="w-4 h-4 text-slate-600" />
          <span>Linguistic Calibration & FAQs</span>
        </button>
      </div>

      {/* Pages Router Display */}
      <div className="min-h-[500px]">
        {activeTab === 'companion' && (
          <CompanionMode 
            autoSpeak={autoSpeak}
            onSetStatus={setStatusText}
            onSetTranslating={setIsTranslating}
            onSetError={setRecognitionError}
          />
        )}

        {activeTab === 'duo' && (
          <DuoMode 
            autoSpeak={autoSpeak}
            onSetStatus={setStatusText}
            onSetTranslating={setIsTranslating}
            onSetError={setRecognitionError}
          />
        )}

        {activeTab === 'omni' && (
          <OmniMode 
            autoSpeak={autoSpeak}
            onSetStatus={setStatusText}
            onSetTranslating={setIsTranslating}
            onSetError={setRecognitionError}
          />
        )}

        {activeTab === 'guide' && (
          <LearningGuides />
        )}
      </div>

    </div>
  );
}
