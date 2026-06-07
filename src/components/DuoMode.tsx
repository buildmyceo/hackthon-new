import React, { useState, useEffect, useRef } from 'react';
import { Mic, MicOff, Volume2, ArrowLeftRight, Trash2, HelpCircle, Send } from 'lucide-react';
import { ChatMessage, INDIAN_LANGUAGES } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

interface DuoModeProps {
  autoSpeak: boolean;
  onSetStatus: (txt: string) => void;
  onSetTranslating: (val: boolean) => void;
  onSetError: (err: string | null) => void;
}

export default function DuoMode({
  autoSpeak,
  onSetStatus,
  onSetTranslating,
  onSetError
}: DuoModeProps) {
  // Live states
  const [activeMode, setActiveMode] = useState<'single' | 'live'>('live'); // Active toggled is 'live' according to Image 3
  
  // Speakers languages configuration
  const [userALanguage, setUserALanguage] = useState<string>('en-US'); // Matches English in Image 3
  const [userBLanguage, setUserBLanguage] = useState<string>('hi-IN'); // Matches Hindi in Image 3
  
  const [duoMessages, setDuoMessages] = useState<ChatMessage[]>([]);
  const [manualInput, setManualInput] = useState<string>('');

  // Recording status
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [activeMicUser, setActiveMicUser] = useState<'user-a' | 'user-b' | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [latestASpoken, setLatestASpoken] = useState<string>('');
  const [latestBSpoken, setLatestBSpoken] = useState<string>('');
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const userALangObj = INDIAN_LANGUAGES.find(l => l.code === userALanguage) || INDIAN_LANGUAGES[0];
  const userBLangObj = INDIAN_LANGUAGES.find(l => l.code === userBLanguage) || INDIAN_LANGUAGES[1];

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [duoMessages]);

  const onStartSpeech = (messageId: string | null) => {
    setCurrentlyPlayingAudio(messageId);
  };

  const onEndSpeech = () => {
    setCurrentlyPlayingAudio(null);
  };

  const processDuoTranslation = async (speaker: 'user-a' | 'user-b', sourceText: string) => {
    if (!sourceText.trim()) return;

    onSetTranslating(true);
    onSetStatus('Converting live speech...');

    const fromLang = speaker === 'user-a' ? userALangObj : userBLangObj;
    const toLang = speaker === 'user-a' ? userBLangObj : userALangObj;

    // Update screen display panel text instantly
    if (speaker === 'user-a') {
      setLatestASpoken(sourceText);
    } else {
      setLatestBSpoken(sourceText);
    }

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          fromLanguage: fromLang.name,
          toLanguage: toLang.name
        })
      });

      if (!response.ok) {
        throw new Error('Translation failure');
      }

      const { translatedText } = await response.json();

      const newMsg: ChatMessage = {
        id: `live-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        sender: speaker,
        senderName: speaker === 'user-a' ? `A (${fromLang.name})` : `B (${fromLang.name})`,
        originalText: sourceText,
        originalLanguage: fromLang.code,
        translatedText: translatedText || "Translation unavailable",
        translatedLanguage: toLang.code,
        timestamp: new Date()
      };

      setDuoMessages(prev => [...prev, newMsg]);

      // Highlight displays updated for translated response
      if (speaker === 'user-a') {
        setLatestBSpoken(translatedText);
      } else {
        setLatestASpoken(translatedText);
      }

      if (autoSpeak && translatedText) {
        speakText(translatedText, toLang.code, newMsg.id, onStartSpeech, onEndSpeech);
      }
    } catch (err: any) {
      console.error(err);
      onSetError("Translation backend failed. Ensure process.env.GEMINI_API_KEY is configured.");
    } finally {
      onSetTranslating(false);
      onSetStatus('Ready');
    }
  };

  const startRecording = (speaker: 'user-a' | 'user-b', langCode: string) => {
    stopSpeaking();
    onSetError(null);
    setInterimTranscript('');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onSetError("Speech Recognition is not supported by this browser. Try Chrome or paste sample text.");
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = langCode;

      rec.onstart = () => {
        setIsRecognizing(true);
        setActiveMicUser(speaker);
        onSetStatus(`Listening to Speaker ${speaker === 'user-a' ? 'A' : 'B'}...`);
      };

      rec.onresult = (event: any) => {
        let interim = '';
        let final = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            final += event.results[i][0].transcript;
          } else {
            interim += event.results[i][0].transcript;
          }
        }

        if (interim) {
          setInterimTranscript(interim);
        }

        if (final) {
          setInterimTranscript('');
          processDuoTranslation(speaker, final);
          rec.stop();
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          onSetError("Microphone hardware blocked. Enable mic permissions in your address bar.");
        } else if (event.error === 'no-speech') {
          onSetError("No audio captured. Try talking closer to your microphone.");
        } else {
          onSetError(`Speech Capture Alert: ${event.error}`);
        }
        setIsRecognizing(false);
        setActiveMicUser(null);
      };

      rec.onend = () => {
        setIsRecognizing(false);
        setActiveMicUser(null);
        onSetStatus('Ready');
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err) {
      console.error(err);
      onSetError("Microphone configuration failed.");
    }
  };

  const stopRecordingHand = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecognizing(false);
    setActiveMicUser(null);
  };

  const handleSwapAll = () => {
    const temp = userALanguage;
    setUserALanguage(userBLanguage);
    setUserBLanguage(temp);
    
    const tempSpoken = latestASpoken;
    setLatestASpoken(latestBSpoken);
    setLatestBSpoken(tempSpoken);
    
    setDuoMessages([]);
  };

  const handleClearLog = () => {
    setDuoMessages([]);
    setLatestASpoken('');
    setLatestBSpoken('');
  };

  // Pre-configured phrases injection
  const handleSampleClick = (speaker: 'user-a' | 'user-b', phrase: string) => {
    processDuoTranslation(speaker, phrase);
  };

  return (
    <div id="live-page" className="w-full max-w-6xl mx-auto py-4">
      
      {/* Page Title Header - MATCHES IMAGE 3 */}
      <div id="live-title-header" className="text-center mb-6">
        <h1 id="live-main-title" className="text-4xl font-display font-extrabold text-slate-900 tracking-tight">
          BharatBridge <span className="text-saffron">Live</span>
        </h1>
        <p id="live-desc-subtitle" className="text-base text-slate-500 mt-2 font-medium">
          Speak naturally. Hear instantly in another language.
        </p>

        {/* Custom Pill Toggle Mode Switcher - MATCHES IMAGE 3 */}
        <div id="live-mode-pills" className="inline-flex bg-slate-100 p-1 rounded-full mt-6 border border-slate-200/50">
          <button
            id="pill-single-translation"
            onClick={() => setActiveMode('single')}
            className={`px-4 py-2 text-xs font-bold rounded-full transition-all cursor-pointer ${
              activeMode === 'single'
                ? 'bg-saffron text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Single Translation
          </button>
          <button
            id="pill-live-conversation"
            onClick={() => setActiveMode('live')}
            className={`px-4 py-2 text-xs font-bold rounded-full transition-all cursor-pointer ${
              activeMode === 'live'
                ? 'bg-saffron text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Live Conversation
          </button>
        </div>
      </div>

      {/* Main Container */}
      {activeMode === 'single' ? (
        /* Single Translation Container Panel */
        <div id="single-translation-box" className="bg-white rounded-2xl border border-slate-200/70 p-6 shadow-xs max-w-2xl mx-auto">
          <div className="flex justify-between items-center mb-4">
            <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Single Voice Capture</span>
            <div className="flex gap-2">
              <select
                id="single-input-lang"
                value={userALanguage}
                onChange={(e) => setUserALanguage(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1 text-xs font-bold"
              >
                {INDIAN_LANGUAGES.map(l => (
                  <option key={`single-a-${l.code}`} value={l.code}>{l.name}</option>
                ))}
              </select>
              <div className="p-1 text-slate-400">&rarr;</div>
              <select
                id="single-output-lang"
                value={userBLanguage}
                onChange={(e) => setUserBLanguage(e.target.value)}
                className="bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1 text-xs font-bold"
              >
                {INDIAN_LANGUAGES.map(l => (
                  <option key={`single-b-${l.code}`} value={l.code}>{l.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="bg-slate-50 rounded-xl p-4 min-h-[120px] mb-4 flex flex-col justify-between border border-slate-100">
            <p className="text-slate-800 text-sm leading-relaxed whitespace-pre-wrap">
              {latestASpoken || <span className="text-slate-400 italic">Click the mic, select speech language, and read aloud...</span>}
            </p>
            {isRecognizing && activeMicUser === 'user-a' && (
              <p className="text-xs text-saffron mt-2 font-mono">🎙️ capturing: {interimTranscript}</p>
            )}
          </div>

          <div className="flex justify-center items-center gap-4">
            <button
              id="single-mic-btn"
              onClick={() => {
                if (isRecognizing) stopRecordingHand();
                else startRecording('user-a', userALangObj.code);
              }}
              className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${
                isRecognizing ? 'bg-red-500 text-white animate-pulse' : 'bg-saffron text-white hover:scale-105 hover:opacity-95'
              }`}
            >
              <Mic className="w-6 h-6" />
            </button>
          </div>
        </div>
      ) : (
        /* Split Landscape Side-by-Side Conversation Container - MATCHES IMAGE 3 */
        <div id="live-workspace-grid" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            
            {/* COLUMN 1: SPEAKER A */}
            <div id="speaker-a-card" className="bg-white border border-slate-200/60 rounded-3xl p-6 shadow-xs flex flex-col justify-between min-h-[380px] transition-all relative overflow-hidden">
              
              {/* Header inside Speaker A Card */}
              <div id="speaker-a-header" className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div id="speaker-a-title-group" className="flex items-center gap-3">
                  <div id="speaker-a-avatar" className="w-10 h-10 bg-[#1A365D] rounded-full flex items-center justify-center text-white font-black text-sm shadow-xs">
                    A
                  </div>
                  <span id="speaker-a-label" className="font-bold text-slate-800 text-base">Speaker A</span>
                </div>
                
                {/* Language Picker Dropdown */}
                <select
                  id="speaker-a-lang"
                  value={userALanguage}
                  onChange={(e) => setUserALanguage(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-slate-400 focus:outline-none"
                >
                  {INDIAN_LANGUAGES.map(lang => (
                    <option key={`live-select-a-${lang.code}`} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Spoken content/status Area inside Card */}
              <div id="speaker-a-content-box" className="flex-1 flex flex-col justify-center py-6 text-center">
                {isRecognizing && activeMicUser === 'user-a' ? (
                  <div className="space-y-2">
                    <p className="text-saffron font-bold text-xl animate-pulse">Speak now...</p>
                    <p className="text-slate-500 font-mono text-sm max-w-sm mx-auto italic">
                      "{interimTranscript || 'Waiting for voice hardware...'}"
                    </p>
                  </div>
                ) : latestASpoken ? (
                  <div className="space-y-3">
                    <p className="text-slate-800 text-lg md:text-xl font-medium leading-relaxed max-w-md mx-auto">
                      "{latestASpoken}"
                    </p>
                    <div className="flex justify-center">
                      <button
                        onClick={() => speakText(latestASpoken, userALangObj.code, 'speak-a', () => {}, () => {})}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg transition-colors"
                        title="Pronounce again"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-400 text-lg md:text-xl font-medium tracking-tight">
                    Tap mic and start speaking...
                  </p>
                )}
              </div>

              {/* Bottom Quick-Samples / Microphone Button inside Card */}
              <div id="speaker-a-footer-tools" className="mt-4 pt-4 border-t border-slate-50 flex flex-col items-center">
                
                {/* Samples quick-tap chips */}
                <div className="w-full mb-4">
                  <p className="text-[10px] text-slate-400 uppercase font-bold text-center tracking-wider mb-2">Fast Samples</p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {userALangObj.samples.slice(0, 3).map((s, idx) => (
                      <button
                        key={`sample-a-${idx}`}
                        onClick={() => handleSampleClick('user-a', s)}
                        className="text-[10px] bg-slate-50 hover:bg-amber-50 text-slate-600 border border-slate-200 hover:border-saffron rounded-full px-2.5 py-1 text-left line-clamp-1 transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Main Mic trigger */}
                <div id="speaker-a-mic-trigger" className="relative flex justify-center mt-1">
                  {isRecognizing && activeMicUser === 'user-a' && (
                    <div className="absolute -inset-2 rounded-full bg-saffron/20 animate-ripple"></div>
                  )}
                  <button
                    id="speaker-a-mic-btn"
                    type="button"
                    onClick={() => {
                      if (isRecognizing && activeMicUser === 'user-a') stopRecordingHand();
                      else startRecording('user-a', userALangObj.code);
                    }}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                      isRecognizing && activeMicUser === 'user-a'
                        ? 'bg-red-500 text-white animate-bounce'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border border-slate-200/50'
                    }`}
                  >
                    <Mic className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>

            {/* COLUMN 2: SPEAKER B */}
            <div id="speaker-b-card" className="bg-white border border-slate-200/60 rounded-3xl p-6 shadow-xs flex flex-col justify-between min-h-[380px] transition-all relative overflow-hidden">
              
              {/* Header inside Speaker B Card */}
              <div id="speaker-b-header" className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div id="speaker-b-title-group" className="flex items-center gap-3">
                  <div id="speaker-b-avatar" className="w-10 h-10 bg-[#1B8A5A] rounded-full flex items-center justify-center text-white font-black text-sm shadow-xs">
                    B
                  </div>
                  <span id="speaker-b-label" className="font-bold text-slate-800 text-base">Speaker B</span>
                </div>
                
                {/* Language Picker Dropdown */}
                <select
                  id="speaker-b-lang"
                  value={userBLanguage}
                  onChange={(e) => setUserBLanguage(e.target.value)}
                  className="bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-xl px-3 py-1.5 text-xs focus:ring-1 focus:ring-slate-400 focus:outline-none"
                >
                  {INDIAN_LANGUAGES.map(lang => (
                    <option key={`live-select-b-${lang.code}`} value={lang.code}>
                      {lang.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Spoken content/status Area inside Card */}
              <div id="speaker-b-content-box" className="flex-1 flex flex-col justify-center py-6 text-center">
                {isRecognizing && activeMicUser === 'user-b' ? (
                  <div className="space-y-2">
                    <p className="text-[#1B8A5A] font-bold text-xl animate-pulse">Speak now...</p>
                    <p className="text-slate-500 font-mono text-sm max-w-sm mx-auto italic">
                      "{interimTranscript || 'Waiting for voice hardware...'}"
                    </p>
                  </div>
                ) : latestBSpoken ? (
                  <div className="space-y-3">
                    <p className="text-slate-800 text-lg md:text-xl font-medium leading-relaxed max-w-md mx-auto">
                      "{latestBSpoken}"
                    </p>
                    <div className="flex justify-center">
                      <button
                        onClick={() => speakText(latestBSpoken, userBLangObj.code, 'speak-b', () => {}, () => {})}
                        className="p-1.5 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-lg transition-colors"
                        title="Pronounce again"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-slate-350 text-lg md:text-xl font-medium tracking-tight">
                    Awaiting translation...
                  </p>
                )}
              </div>

              {/* Bottom Quick-Samples / Microphone Button inside Card */}
              <div id="speaker-b-footer-tools" className="mt-4 pt-4 border-t border-slate-50 flex flex-col items-center">
                
                {/* Samples quick-tap chips */}
                <div className="w-full mb-4">
                  <p className="text-[10px] text-slate-400 uppercase font-bold text-center tracking-wider mb-2">Fast Samples</p>
                  <div className="flex flex-wrap justify-center gap-1.5">
                    {userBLangObj.samples.slice(0, 3).map((s, idx) => (
                      <button
                        key={`sample-b-${idx}`}
                        onClick={() => handleSampleClick('user-b', s)}
                        className="text-[10px] bg-slate-50 hover:bg-emerald-50 text-slate-600 border border-slate-200 hover:border-[#1B8A5A] rounded-full px-2.5 py-1 text-left line-clamp-1 transition-all"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Main Mic trigger */}
                <div id="speaker-b-mic-trigger" className="relative flex justify-center mt-1">
                  {isRecognizing && activeMicUser === 'user-b' && (
                    <div className="absolute -inset-2 rounded-full bg-emerald-500/20 animate-ripple"></div>
                  )}
                  <button
                    id="speaker-b-mic-btn"
                    type="button"
                    onClick={() => {
                      if (isRecognizing && activeMicUser === 'user-b') stopRecordingHand();
                      else startRecording('user-b', userBLangObj.code);
                    }}
                    className={`w-14 h-14 rounded-full flex items-center justify-center transition-all cursor-pointer shadow-sm ${
                      isRecognizing && activeMicUser === 'user-b'
                        ? 'bg-red-500 text-white animate-bounce'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80 hover:text-slate-900 border border-slate-100'
                    }`}
                  >
                    <Mic className="w-6 h-6" />
                  </button>
                </div>
              </div>
            </div>

          </div>

          {/* Dialog Log / Stream chronological feed at bottom */}
          <div id="live-dialog-log-container" className="bg-white border border-slate-200/50 rounded-2xl p-5 shadow-xs">
            <div id="live-log-header" className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Chronological Dialogue Feed</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  id="swap-users-btn"
                  onClick={handleSwapAll}
                  className="p-1 px-2.5 bg-slate-100 text-slate-600 hover:color-slate-900 hover:bg-slate-200 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  title="Swap languages setup"
                >
                  <ArrowLeftRight className="w-3 h-3" />
                  Swap roles
                </button>
                {duoMessages.length > 0 && (
                  <button
                    id="clear-log-btn"
                    onClick={handleClearLog}
                    className="p-1 px-2.5 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-lg text-xs font-bold transition flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Clear Log
                  </button>
                )}
              </div>
            </div>

            {duoMessages.length === 0 ? (
              <div className="text-center py-6 text-slate-400 text-sm italic">
                Logs of spoken conversation fragments will list here...
              </div>
            ) : (
              <div id="live-messages-scroll" className="space-y-4 max-h-[250px] overflow-y-auto pr-2">
                {duoMessages.map((msg) => {
                  const isA = msg.sender === 'user-a';
                  return (
                    <div
                      key={msg.id}
                      id={`chat-bubble-${msg.id}`}
                      className={`flex flex-col max-w-[85%] ${isA ? 'mr-auto items-start' : 'ml-auto items-end animate-fade-in'}`}
                    >
                      <span className="text-[10px] text-slate-400 font-bold uppercase mb-1 px-1.5 tracking-wider">
                        {isA ? `Speaker A (${userALangObj.name})` : `Speaker B (${userBLangObj.name})`} &bull; {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit', second:'2-digit'})}
                      </span>
                      
                      <div className={`p-3.5 rounded-2xl border text-sm leading-relaxed ${
                        isA 
                          ? 'bg-slate-50 border-slate-200/70 text-slate-800 rounded-tl-none' 
                          : 'bg-emerald-50 border-emerald-100 text-emerald-950 rounded-tr-none'
                      }`}>
                        <div className="flex justify-between items-start gap-4 mb-1">
                          <p className="font-semibold italic">
                            "{msg.originalText}"
                          </p>
                          <button
                            onClick={() => speakText(msg.originalText, msg.originalLanguage, msg.id, onStartSpeech, onEndSpeech)}
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                              currentlyPlayingAudio === msg.id 
                                ? 'bg-red-500 text-white animate-pulse' 
                                : 'hover:bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 pt-2 border-t border-slate-200/50 flex justify-between items-start gap-3 text-slate-500 font-medium text-xs">
                          <p>
                            <span className="font-extrabold text-[9px] uppercase text-slate-400 tracking-wider mr-1.5">Translated:</span>
                            {msg.translatedText}
                          </p>
                          <button
                            onClick={() => speakText(msg.translatedText, msg.translatedLanguage, `${msg.id}-trans`, onStartSpeech, onEndSpeech)}
                            className={`p-1 rounded-md transition-colors cursor-pointer ${
                              currentlyPlayingAudio === `${msg.id}-trans` 
                                ? 'bg-red-500 text-white animate-pulse' 
                                : 'hover:bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={chatEndRef} />
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
