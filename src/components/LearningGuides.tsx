import React from 'react';
import { HelpCircle, Shield, Globe, Info, Volume2, Key } from 'lucide-react';
import { INDIAN_LANGUAGES } from '../types';

export default function LearningGuides() {
  return (
    <div className="space-y-6 animate-fade-in" id="learning-guides-card">
      <div className="bg-[#000080]/5 border border-slate-200/60 p-6 rounded-3xl">
        <h2 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#000080]" />
          Linguistic Mapping & System Calibration
        </h2>
        <p className="text-slate-600 text-xs font-semibold leading-relaxed mt-1">
          Explore configuration coordinates, BCP-47 codes, underlying scripts, phoneme synthesis engines, and setup guidelines parsed in the Bharat Bridge system.
        </p>
      </div>

      {/* Grid detailing Indian languages support */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {INDIAN_LANGUAGES.map((lang) => (
          <div key={lang.code} className="bg-white border border-slate-200/60 rounded-3xl p-5 space-y-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <span className="w-9 h-9 rounded-xl bg-[#000080] text-white flex items-center justify-center font-black text-xs uppercase shadow-xs">
                {lang.code.slice(0, 2).toUpperCase()}
              </span>
              <div className="text-right">
                <h4 className="text-sm font-black text-slate-800">{lang.name}</h4>
                <span className="text-[10px] font-bold text-[#FF9933] uppercase">{lang.nativeName}</span>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg">
                <span className="text-slate-500 font-bold uppercase text-[9px]">BCP-47 Tag:</span>
                <code className="text-[#000080] font-mono font-bold bg-[#000080]/5 px-1.5 py-0.5 rounded text-[10px]">
                  {lang.code}
                </code>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-2 rounded-lg">
                <span className="text-slate-500 font-bold uppercase text-[9px]">Local script:</span>
                <span className="text-slate-700 font-semibold">{lang.name === 'Hindi' || lang.name === 'Marathi' ? 'Devanagari' : lang.name === 'Bengali' ? 'Bengali-Assamese' : lang.name === 'Tamil' ? 'Tamil Script' : 'Telugu Script'}</span>
              </div>
            </div>

            <div className="bg-[#F7F4EF]/35 p-3 rounded-2xl">
              <span className="text-[9.5px] uppercase font-black text-gray-400 block mb-1">Standard Intro String:</span>
              <p className="text-[11px] text-slate-700 font-bold leading-normal italic">
                "{lang.greeting}"
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Advanced Calibration Guidelines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/60 p-6 rounded-3xl space-y-4">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#138808]" /> Troubleshooting Mic & Translation Permissions
          </h3>
          
          <div className="space-y-3.5 text-xs text-slate-600 font-medium leading-relaxed">
            <div className="p-3 bg-[#138808]/5 border-l-4 border-[#138808] rounded-r-xl space-y-1">
              <span className="font-bold text-[#138808] uppercase text-[10px]">Browser Toolbar Verification:</span>
              <p>Look at your browser's address bar. Make sure the microphone toggle is permitted for this site. In Sandbox containers, standard permissions are inherited, but browser security layers may require explicit toggles.</p>
            </div>
            
            <div className="p-3 bg-[#000080]/5 border-l-4 border-[#000080] rounded-r-xl space-y-1">
              <span className="font-bold text-[#000080] uppercase text-[10px]">Toolbar Bypass Shortcut:</span>
              <p>Because this app operates inside an iframe, Chrome or Safari might lock audio recording capabilities. Click the <strong>Open in New Tab natively</strong> link in any error box to run directly in a full window, which allows native browser prompt flags to trigger.</p>
            </div>
          </div>
        </div>

        <div className="bg-white border border-slate-200/60 p-6 rounded-3xl space-y-4">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2">
            <Key className="w-4 h-4 text-[#FF9933]" /> Calibrating Gemini AI Credentials
          </h3>

          <div className="space-y-3 text-xs leading-relaxed text-slate-600 font-medium">
            <p>Bharat Bridge utilizes multi-modal translation and auto-classification routines proxying safely through the safe Node.js back-end. This preserves security credentials from side-channel or client-side leaks.</p>
            
            <div className="p-3 bg-[#FF9933]/5 border-l-4 border-[#FF9933] rounded-r-xl space-y-1">
              <span className="font-semibold text-amber-950 uppercase text-[10px]">Required Environment Secrets:</span>
              <p>Please ensure you configure your API key in the platform workspace: <code>GEMINI_API_KEY</code>. You can do this by using the Settings Secrets panel in AI Studio.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
