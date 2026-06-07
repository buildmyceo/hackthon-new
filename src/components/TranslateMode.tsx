import React, { useState } from 'react';
import { ArrowLeftRight, Volume2, RefreshCw, Copy, Check, Sparkles } from 'lucide-react';
import { INDIAN_LANGUAGES } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

export default function TranslateMode() {
  const [fromLangCode, setFromLangCode] = useState<string>('en-US');
  const [toLangCode, setToLangCode] = useState<string>('hi-IN');
  const [sourceText, setSourceText] = useState<string>('');
  const [translatedText, setTranslatedText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [isPlayingSource, setIsPlayingSource] = useState<boolean>(false);
  const [isPlayingTarget, setIsPlayingTarget] = useState<boolean>(false);

  const fromLangObj = INDIAN_LANGUAGES.find(l => l.code === fromLangCode) || INDIAN_LANGUAGES[0];
  const toLangObj = INDIAN_LANGUAGES.find(l => l.code === toLangCode) || INDIAN_LANGUAGES[1];

  const handleSwap = () => {
    setFromLangCode(toLangCode);
    setToLangCode(fromLangCode);
    setSourceText(translatedText);
    setTranslatedText(sourceText);
  };

  const handleTranslate = async () => {
    if (!sourceText.trim()) return;
    setIsLoading(true);
    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          fromLanguage: fromLangObj.name,
          toLanguage: toLangObj.name
        })
      });

      if (!response.ok) {
        throw new Error('Translation failed');
      }

      const data = await response.json();
      setTranslatedText(data.translatedText || '');
    } catch (error) {
      console.error(error);
      setTranslatedText('Error: Failed to fetch translation from server.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePlayAudio = (text: string, langCode: string, isSource: boolean) => {
    stopSpeaking();
    if (isSource) {
      if (isPlayingSource) {
        setIsPlayingSource(false);
        return;
      }
      setIsPlayingSource(true);
      speakText(
        text,
        langCode,
        'source',
        () => setIsPlayingSource(true),
        () => setIsPlayingSource(false)
      );
    } else {
      if (isPlayingTarget) {
        setIsPlayingTarget(false);
        return;
      }
      setIsPlayingTarget(true);
      speakText(
        text,
        langCode,
        'target',
        () => setIsPlayingTarget(true),
        () => setIsPlayingTarget(false)
      );
    }
  };

  return (
    <div id="translate-page" className="w-full max-w-6xl mx-auto py-4">
      {/* Page Header */}
      <div className="mb-6">
        <h1 id="translate-title" className="text-3xl font-display font-bold text-slate-900 tracking-tight">Translate</h1>
        <p id="translate-subtitle" className="text-sm text-slate-500 mt-1 flex items-center gap-1.5 font-medium">
          <Sparkles className="w-4 h-4 text-saffron" />
          Powered by Gemini AI — supporting 6 Indian languages
        </p>
      </div>

      {/* Main Translation Cards Group - MATCHES IMAGE 2 LAYOUT */}
      <div id="translate-workspace" className="bg-white rounded-2xl border border-slate-200/60 overflow-hidden shadow-xs">
        
        {/* Languages Selection Bar with Tabs and Swap Button */}
        <div id="translate-languages-bar" className="flex flex-col md:flex-row items-center border-b border-slate-100 bg-slate-50/50">
          
          {/* FROM Language Tabs */}
          <div id="from-language-tabs" className="flex flex-wrap flex-1 items-center gap-1 p-3">
            {INDIAN_LANGUAGES.map((lang) => (
              <button
                key={`from-${lang.code}`}
                id={`btn-from-${lang.code}`}
                onClick={() => setFromLangCode(lang.code)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  fromLangCode === lang.code
                    ? 'bg-amber-100 text-amber-800 border border-amber-200/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>

          {/* Swap Accent Widget Circle Container */}
          <div id="swap-button-container" className="py-2 md:py-0 px-2 flex items-center justify-center">
            <button
              id="swap-languages-btn"
              onClick={handleSwap}
              className="p-2 bg-white border border-slate-200 rounded-full text-slate-500 hover:text-slate-800 hover:border-slate-300 transition-all hover:scale-105 active:scale-95 cursor-pointer flex items-center justify-center shadow-xs"
              title="Swap Languages"
            >
              <ArrowLeftRight className="w-4 h-4 text-slate-700" />
            </button>
          </div>

          {/* TO Language Tabs */}
          <div id="to-language-tabs" className="flex flex-wrap flex-1 items-center gap-1 p-3 md:pl-6 justify-start md:justify-start">
            {INDIAN_LANGUAGES.map((lang) => (
              <button
                key={`to-${lang.code}`}
                id={`btn-to-${lang.code}`}
                onClick={() => setToLangCode(lang.code)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                  toLangCode === lang.code
                    ? 'bg-amber-100 text-amber-800 border border-amber-200/50'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {lang.name}
              </button>
            ))}
          </div>
        </div>

        {/* Translation Content Area - side-by-side with border divider */}
        <div id="translate-content-grid" className="grid grid-cols-1 md:grid-cols-2 min-h-[300px]">
          
          {/* Input Side */}
          <div id="translate-input-column" className="p-5 flex flex-col justify-between border-b md:border-b-0 md:border-r border-slate-100 relative">
            <textarea
              id="translate-input-textarea"
              value={sourceText}
              onChange={(e) => setSourceText(e.target.value.slice(0, 500))}
              placeholder={`Enter text in ${fromLangObj.name}...`}
              className="w-full h-44 text-slate-900 placeholder:text-gray-400 text-base md:text-lg focus:outline-hidden resize-none leading-relaxed"
            />
            
            <div id="translate-input-controls" className="flex items-center justify-between pt-4 border-t border-slate-50 mt-4">
              <div id="input-audio-tools" className="flex items-center gap-2">
                {sourceText.trim() && (
                  <button
                    id="play-source-audio-btn"
                    onClick={() => handlePlayAudio(sourceText, fromLangCode, true)}
                    className={`p-2 rounded-lg hover:bg-slate-100 transition-colors ${
                      isPlayingSource ? 'text-saffron bg-amber-50' : 'text-slate-400 hover:text-slate-700'
                    }`}
                    title="Listen code pronunciation"
                  >
                    <Volume2 className={`w-4 h-4 ${isPlayingSource ? 'animate-bounce' : ''}`} />
                  </button>
                )}
                <span id="character-counter" className="text-xs text-slate-400 font-mono">
                  {sourceText.length} / 500
                </span>
              </div>

              <button
                id="do-translate-btn"
                onClick={handleTranslate}
                disabled={isLoading || !sourceText.trim()}
                className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer ${
                  sourceText.trim()
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                }`}
              >
                {isLoading && <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />}
                {isLoading ? 'Translating...' : 'Translate'}
              </button>
            </div>
          </div>

          {/* Translation Output Side */}
          <div id="translate-output-column" className="p-5 flex flex-col justify-between bg-slate-50/40">
            <div id="translate-output-container">
              {translatedText ? (
                <p id="translated-result-text" className="text-slate-950 text-base md:text-lg leading-relaxed whitespace-pre-wrap font-medium">
                  {translatedText}
                </p>
              ) : (
                <p id="placeholder-result-text" className="text-slate-400 text-base md:text-lg italic">
                  Translation will appear here...
                </p>
              )}
            </div>

            {translatedText && (
              <div id="translate-output-controls" className="flex items-center justify-between pt-4 border-t border-slate-100/60 mt-4">
                <div id="output-audio-tools" className="flex items-center gap-2">
                  <button
                    id="play-target-audio-btn"
                    onClick={() => handlePlayAudio(translatedText, toLangCode, false)}
                    className={`p-2 rounded-lg hover:bg-slate-100 transition-colors ${
                      isPlayingTarget ? 'text-saffron bg-amber-50' : 'text-slate-400 hover:text-slate-700'
                    }`}
                    title="Speak translation"
                  >
                    <Volume2 className={`w-4 h-4 ${isPlayingTarget ? 'animate-bounce' : ''}`} />
                  </button>
                </div>

                <div id="output-text-actions" className="flex items-center gap-2">
                  <button
                    id="copy-translation-btn"
                    onClick={() => handleCopyText(translatedText)}
                    className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors flex items-center gap-1.5 text-xs font-semibold"
                    title="Copy Translation"
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" />
                        <span className="text-emerald-700">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Footer Info Segment with Circle Flags - MATCHES IMAGE 2 / 5 FOOTER */}
      <div id="supported-languages-footer" className="mt-8 border-t border-slate-200/50 pt-6">
        <h4 id="supported-langs-title" className="text-xs font-black uppercase text-slate-400 tracking-wider mb-4">Supported Languages</h4>
        <div id="supported-langs-capsules" className="flex flex-wrap gap-3">
          {INDIAN_LANGUAGES.map((lang) => (
            <div
              key={`pill-${lang.code}`}
              id={`pill-${lang.code}`}
              className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-200 rounded-full text-slate-700 font-semibold text-sm shadow-2xs hover:border-slate-300 transition-all"
            >
              <span className="w-6 h-6 bg-slate-100 text-[#000080] font-black text-xs font-display flex items-center justify-center rounded-full border border-slate-200/40">
                {lang.flag}
              </span>
              <span className="text-slate-800 text-sm font-medium">{lang.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
