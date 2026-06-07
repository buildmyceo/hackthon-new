/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import SpeechBridge from './components/SpeechBridge';
import { Sparkles, Globe, Heart, Shield, HelpCircle, FileText } from 'lucide-react';

export default function App() {
  return (
    <div className="min-h-screen bg-[#F7F4EF] flex flex-col justify-between selection:bg-amber-100 selection:text-amber-800">
      
      {/* Decorative top-bar saffron/navy/green accent strip */}
      <div className="h-1.5 w-full bg-gradient-to-r from-[#FF9933] via-[#000080] to-[#138808]"></div>

      {/* Main Container */}
      <main className="flex-grow">
        <SpeechBridge />
      </main>

      {/* Trust & Craftsmanship Info panels (Anti-SLOP, informative & minimalist) */}
      <section className="bg-white border-t border-slate-100 py-10 px-6">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-8">
          
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-amber-50 text-amber-700 rounded-lg">
                <Shield className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
                Sovereign Privacy Guard
              </h4>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              No private conversation audio metrics or logs are recorded or stored. Translating occurs entirely securely at transient session endpoints via official cloud service rules.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-indigo-50 text-indigo-700 rounded-lg">
                <Globe className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
                Dialect-Agnostic Audio
              </h4>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Accepts spoken variations in standard phrasing. Integrated synthesis adapts automatically to BCP-47 phoneme structures to replicate indigenous Indian accents.
            </p>
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <span className="p-1.5 bg-rose-50 text-rose-700 rounded-lg">
                <HelpCircle className="w-4 h-4" />
              </span>
              <h4 className="text-sm font-semibold text-slate-800 uppercase tracking-wider">
                Microphone Permissions
              </h4>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              If running in a secure browser sandbox container, ensure mic access is checked in the browser toolbar or run the app in a dedicated tab directly.
            </p>
          </div>

        </div>
      </section>

      {/* Beautiful humble Footer */}
      <footer className="bg-slate-50 border-t border-slate-100 py-6 px-6 text-center">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-400 font-medium">
            &copy; 2026 Bharat Bridge Inc. Connecting the hearts, languages, and dialects of India.
          </p>
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <span>Crafted for true multi-lingual voice communication with</span>
            <Heart className="w-3 h-3 text-red-500 fill-red-500" />
            <span>in India</span>
          </div>
        </div>
      </footer>

    </div>
  );
}

