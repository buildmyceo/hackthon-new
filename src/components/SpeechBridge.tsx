import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, VolumeX, RotateCcw, HelpCircle, 
  ChevronRight, Sparkles, MessageCircle, RefreshCw, Send,
  Layers, ArrowLeftRight, Check, AlertCircle, Info, AppWindow
} from 'lucide-react';
import { ChatMessage, Language, BridgeConfig, INDIAN_LANGUAGES } from '../types';

export default function SpeechBridge() {
  const [activeTab, setActiveTab ] = useState<'duo' | 'companion'>('companion');
  
  // App Config States
  const [config, setConfig] = useState<BridgeConfig>({
    userALanguage: 'hi-IN',
    userBLanguage: 'ta-IN',
    autoSpeak: true,
    useDualMic: true
  });

  // Companion Chat state (User language is A, Bot language is B)
  const [companionUserLanguage, setCompanionUserLanguage] = useState<string>('mr-IN');
  const [companionBotLanguage, setCompanionBotLanguage] = useState<string>('hi-IN');

  // Conversation transcripts
  const [duoMessages, setDuoMessages] = useState<ChatMessage[]>([]);
  const [companionMessages, setCompanionMessages] = useState<ChatMessage[]>([]);

  // Speech API States
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [activeMicUser, setActiveMicUser] = useState<'user-a' | 'user-b' | 'companion-user' | null>(null);
  const [recognitionError, setRecognitionError] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  
  // Custom manual typing input if user doesn't have mic / permission is denied
  const [manualInputUserA, setManualInputUserA] = useState<string>('');
  const [manualInputUserB, setManualInputUserB] = useState<string>('');
  const [manualInputCompanion, setManualInputCompanion] = useState<string>('');

  // Status message state
  const [statusText, setStatusText] = useState<string>('Ready');
  const [isTranslating, setIsTranslating] = useState<boolean>(false);
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);

  // References
  const recognitionRef = useRef<any>(null);
  const duoEndRef = useRef<HTMLDivElement>(null);
  const companionEndRef = useRef<HTMLDivElement>(null);

  const userALangObj = INDIAN_LANGUAGES.find(l => l.code === config.userALanguage) || INDIAN_LANGUAGES[0];
  const userBLangObj = INDIAN_LANGUAGES.find(l => l.code === config.userBLanguage) || INDIAN_LANGUAGES[1];
  
  const companionUserLangObj = INDIAN_LANGUAGES.find(l => l.code === companionUserLanguage) || INDIAN_LANGUAGES[2];
  const companionBotLangObj = INDIAN_LANGUAGES.find(l => l.code === companionBotLanguage) || INDIAN_LANGUAGES[0];

  // Auto scroll logic
  useEffect(() => {
    if (activeTab === 'duo') {
      duoEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    } else {
      companionEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [duoMessages, companionMessages, activeTab]);

  // Clean up SpeechSynthesis and SpeechRecognition on unmount
  useEffect(() => {
    return () => {
      stopSpeaking();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          console.error(e);
        }
      }
    };
  }, []);

  // Set default intro messages
  useEffect(() => {
    if (duoMessages.length === 0) {
      setDuoMessages([
        {
          id: 'welcome-1',
          sender: 'user-a',
          senderName: userALangObj.name,
          originalText: userALangObj.greeting,
          originalLanguage: userALangObj.code,
          translatedText: `Hello! Welcome to Bharat Bridge. (Auto-translated to ${userBLangObj.name})`,
          translatedLanguage: userBLangObj.code,
          timestamp: new Date()
        }
      ]);
    }
  }, [config.userALanguage, config.userBLanguage]);

  useEffect(() => {
    // Generate fresh botanical greeting
    setCompanionMessages([
      {
        id: 'welcome-bot',
        sender: 'bot',
        senderName: `Companion Bot (${companionBotLangObj.name})`,
        originalText: companionBotLangObj.greeting,
        originalLanguage: companionBotLangObj.code,
        translatedText: `Hello! I am speaking natively in ${companionBotLangObj.name}. Start chatting with me in ${companionUserLangObj.name}, and Bharat Bridge will automatically convert our speech!`,
        translatedLanguage: companionUserLangObj.code,
        timestamp: new Date()
      }
    ]);
  }, [companionUserLanguage, companionBotLanguage]);

  // Web Speech Synthesis (TTS) Playback
  const speakText = (text: string, languageCode: string, messageId: string) => {
    stopSpeaking();

    if (!window.speechSynthesis) {
      console.warn('SpeechSynthesis is not supported by your browser.');
      return;
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = languageCode;

    // Look for matching native voices
    const voices = window.speechSynthesis.getVoices();
    const voice = voices.find(v => v.lang.startsWith(languageCode.split('-')[0]));
    if (voice) {
      utterance.voice = voice;
    }

    utterance.onstart = () => {
      setCurrentlyPlayingAudio(messageId);
    };

    utterance.onend = () => {
      setCurrentlyPlayingAudio(null);
    };

    utterance.onerror = (e) => {
      console.error('Speech synthesis utterance error:', e);
      setCurrentlyPlayingAudio(null);
    };

    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setCurrentlyPlayingAudio(null);
    }
  };

  // Switch languages cleanly
  const handleSwapDuoLanguages = () => {
    setConfig(prev => ({
      ...prev,
      userALanguage: prev.userBLanguage,
      userBLanguage: prev.userALanguage
    }));
    setDuoMessages([]);
  };

  const handleSwapCompanionLanguages = () => {
    const tempUser = companionUserLanguage;
    setCompanionUserLanguage(companionBotLanguage);
    setCompanionBotLanguage(tempUser);
    setCompanionMessages([]);
  };

  // Web Speech API Microphone Capture Setup
  const startRecording = (speaker: 'user-a' | 'user-b' | 'companion-user', langCode: string) => {
    stopSpeaking();
    setRecognitionError(null);
    setInterimTranscript('');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setRecognitionError("Web Speech Recognition is not supported directly in this browser. Please use Chrome, Edge, or Safari, or use the manual text translation boxes below.");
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
        setStatusText(`Listening to ${speaker === 'user-a' ? userALangObj.name : speaker === 'user-b' ? userBLangObj.name : companionUserLangObj.name}...`);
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
          handleSpeechSuccess(speaker, final);
          rec.stop();
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        if (event.error === 'not-allowed') {
          setRecognitionError("Microphone access denied. Please click the address bar to grant microphone permissions or click the 'Open in New Tab' button in the toolbar to run natively.");
        } else if (event.error === 'no-speech') {
          setRecognitionError("No speech detected. Please speak clearly into your mic.");
        } else {
          setRecognitionError(`Speech recognition error: ${event.error}`);
        }
        setIsRecognizing(false);
        setActiveMicUser(null);
      };

      rec.onend = () => {
        setIsRecognizing(false);
        setActiveMicUser(null);
        setStatusText('Ready');
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      console.error(err);
      setRecognitionError("Failed to initiate microphone speech recognition module.");
    }
  };

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecognizing(false);
    setActiveMicUser(null);
  };

  // Handles translated result insertion and speech synthesis triggering
  const handleSpeechSuccess = async (speaker: 'user-a' | 'user-b' | 'companion-user', text: string) => {
    if (!text.trim()) return;

    if (speaker === 'user-a' || speaker === 'user-b') {
      await processDuoTranslation(speaker, text);
    } else if (speaker === 'companion-user') {
      await processCompanionTurn(text);
    }
  };

  // Duo Bridge API call and state compilation
  const processDuoTranslation = async (speaker: 'user-a' | 'user-b', sourceText: string) => {
    setIsTranslating(true);
    setStatusText('Translating Indian dialects...');
    
    const fromLang = speaker === 'user-a' ? userALangObj : userBLangObj;
    const toLang = speaker === 'user-a' ? userBLangObj : userALangObj;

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
        throw new Error('Translation backend error');
      }

      const { translatedText } = await response.json();
      
      const newMessage: ChatMessage = {
        id: `duo-msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        sender: speaker,
        senderName: speaker === 'user-a' ? `A (${fromLang.name})` : `B (${fromLang.name})`,
        originalText: sourceText,
        originalLanguage: fromLang.code,
        translatedText: translatedText || "Translation unavailable",
        translatedLanguage: toLang.code,
        timestamp: new Date()
      };

      setDuoMessages(prev => [...prev, newMessage]);

      // Automatically speak translation back if enabled
      if (config.autoSpeak && translatedText) {
        speakText(translatedText, toLang.code, newMessage.id);
      }
    } catch (err: any) {
      console.error('Translation failed:', err);
      setRecognitionError("Gemini Server Key is missing or translation failed. Use manual fallback if offline.");
    } finally {
      setIsTranslating(false);
      setStatusText('Ready');
    }
  };

  // Companion Bot API call and automated conversational response
  const processCompanionTurn = async (sourceText: string) => {
    setIsTranslating(true);
    setStatusText('Bot is understanding & replying...');

    // 1. Add user manual question immediately to the UI
    const userMessage: ChatMessage = {
      id: `comp-user-${Date.now()}`,
      sender: 'user',
      senderName: `You (${companionUserLangObj.name})`,
      originalText: sourceText,
      originalLanguage: companionUserLangObj.code,
      translatedText: sourceText, // locally it is the user's primary
      translatedLanguage: companionUserLangObj.code,
      timestamp: new Date()
    };

    setCompanionMessages(prev => [...prev, userMessage]);

    try {
      // Send to server to get bot response in bot native language AND translated to user's native language
      const response = await fetch('/api/chat-companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: sourceText,
          userLanguage: companionUserLangObj.name,
          companionLanguage: companionBotLangObj.name
        })
      });

      if (!response.ok) {
        throw new Error('Companion service unavailable');
      }

      const { reply, replyTranslated } = await response.json();

      const botMessage: ChatMessage = {
        id: `comp-bot-${Date.now()}`,
        sender: 'bot',
        senderName: `Bridge Bot (${companionBotLangObj.name})`,
        originalText: reply || "...",
        originalLanguage: companionBotLangObj.code,
        translatedText: replyTranslated || "...",
        translatedLanguage: companionUserLangObj.code,
        timestamp: new Date()
      };

      setCompanionMessages(prev => [...prev, botMessage]);

      // Speak bot's native translation automatically
      if (config.autoSpeak && reply) {
        speakText(reply, companionBotLangObj.code, botMessage.id);
      }
    } catch (err: any) {
      console.error(err);
      
      // Local graceful companion fallback in case API key fails
      const fallbackReply = "नमस्ते! (API Key check: Connection timed out. Please verify your GEMINI_API_KEY in Settings Secrets.)";
      const botMessage: ChatMessage = {
        id: `comp-bot-fail-${Date.now()}`,
        sender: 'bot',
        senderName: `Bridge Bot (${companionBotLangObj.name})`,
        originalText: fallbackReply,
        originalLanguage: companionBotLangObj.code,
        translatedText: "Hello! (Connection timed out. Please configure your key in Settings > Secrets!)",
        translatedLanguage: companionUserLangObj.code,
        timestamp: new Date()
      };
      setCompanionMessages(prev => [...prev, botMessage]);
    } finally {
      setIsTranslating(false);
      setStatusText('Ready');
    }
  };

  // Keyboard Form Submit helpers
  const handleManualSubmitA = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputUserA.trim()) return;
    processDuoTranslation('user-a', manualInputUserA);
    setManualInputUserA('');
  };

  const handleManualSubmitB = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputUserB.trim()) return;
    processDuoTranslation('user-b', manualInputUserB);
    setManualInputUserB('');
  };

  const handleManualSubmitCompanion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputCompanion.trim()) return;
    processCompanionTurn(manualInputCompanion);
    setManualInputCompanion('');
  };

  const handleQuickTap = (text: string, column: 'user-a' | 'user-b' | 'companion') => {
    if (column === 'user-a') {
      processDuoTranslation('user-a', text);
    } else if (column === 'user-b') {
      processDuoTranslation('user-b', text);
    } else if (column === 'companion') {
      processCompanionTurn(text);
    }
  };

  return (
    <div className="w-full max-w-6xl mx-auto px-4 py-8">
      {/* Top Banner - Interactive Navigation Panel styled with Vibrant Palette layout */}
      <nav className="flex flex-col md:flex-row items-center justify-between px-8 py-5 bg-white border border-slate-200/50 rounded-2xl mb-8 shadow-xs gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#FF9933] rounded-full flex items-center justify-center text-white font-bold text-xl shadow-[0_2px_8px_rgba(255,153,51,0.25)]">B</div>
          <span className="text-2xl font-black tracking-tighter">
            BHARAT<span className="text-[#000080]">BRIDGE</span> <span className="text-[#138808]">AI</span>
          </span>
        </div>
        
        <div className="flex flex-wrap items-center gap-5 justify-center">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse"></span>
            <span className="text-xs font-bold uppercase tracking-widest text-slate-600">Speech Core Live</span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 bg-slate-100 border border-slate-200/60 rounded-lg">
            <span className="font-bold text-[10px] uppercase text-slate-400">Response</span>
            <span className="text-[#000080] font-black text-xs">98ms</span>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-100 border border-slate-200/60 rounded-lg px-3 py-1">
            <span className="font-bold text-[10px] uppercase text-slate-400">Auto Accuracy</span>
            <span className="font-black text-xs text-[#138808]">99.4%</span>
          </div>
        </div>
      </nav>

      {/* Global Status Bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 bg-white border border-slate-200/40 p-3.5 rounded-2xl shadow-xs">
        <div className="flex items-center gap-3">
          <div className="relative flex h-3 w-3">
            <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isRecognizing || isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
            <span className={`relative inline-flex rounded-full h-3 w-3 ${isRecognizing || isTranslating ? 'bg-[#FF9933]' : 'bg-[#138808]'}`}></span>
          </div>
          <span className="font-mono text-xs text-slate-700 font-bold tracking-wide">
            TRANSLATOR STATUS: {statusText.toUpperCase()}
          </span>
          {isTranslating && (
            <RefreshCw className="w-3.5 h-3.5 text-[#000080] animate-spin" />
          )}
        </div>

        {/* Global Toolbar Options */}
        <div className="flex items-center gap-4">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
            <input 
              type="checkbox" 
              checked={config.autoSpeak} 
              onChange={(e) => setConfig(prev => ({ ...prev, autoSpeak: e.target.checked }))}
              className="rounded border-slate-300 text-[#FF9933] focus:ring-[#FF9933]"
            />
            <Volume2 className="w-3.5 h-3.5 text-slate-500" />
            <span>Voice Playback Loop</span>
          </label>

          <button 
            onClick={() => {
              setDuoMessages([]);
              setCompanionMessages([]);
              stopSpeaking();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 text-xs text-slate-600 hover:text-[#000080] border border-slate-200 hover:border-[#000080]/30 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Clear Threads</span>
          </button>
        </div>
      </div>

      {/* Mic Warning & Errors */}
      {recognitionError && (
        <div className="mb-6 bg-amber-50 border-l-4 border-[#FF9933] p-4 rounded-r-xl">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#FF9933] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-semibold text-amber-950">Audio Notice</p>
              <p className="text-xs text-amber-800 mt-0.5 leading-relaxed">{recognitionError}</p>
              <div className="mt-2.5 flex items-center gap-2">
                <a 
                  href={window.location.href} 
                  target="_blank" 
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-900 underline hover:text-amber-950"
                >
                  <AppWindow className="w-3 h-3" />
                  Open in New Tab natively (Resolves iframe mic limits)
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mode Selector Tabs */}
      <div className="flex border-b border-gray-200 mb-6 gap-2">
        <button
          onClick={() => { setActiveTab('companion'); stopSpeaking(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'companion'
              ? 'border-[#000080] text-[#000080] bg-[#000080]/5'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <MessageCircle className="w-4 h-4 text-[#000080]" />
          <span>Interactive Companion Bot</span>
          <span className="px-1.5 py-0.5 text-[10px] bg-[#FF9933] text-white rounded-full font-mono font-medium">Auto-Speak</span>
        </button>
        <button
          onClick={() => { setActiveTab('duo'); stopSpeaking(); }}
          className={`flex items-center gap-2 px-5 py-3 text-sm font-semibold border-b-2 transition-all cursor-pointer ${
            activeTab === 'duo'
              ? 'border-[#138808] text-[#138808] bg-[#138808]/5'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
          }`}
        >
          <Layers className="w-4 h-4 text-[#138808]" />
          <span>Duo Local Tabletop Bridge</span>
        </button>
      </div>

      {/* Tab 1: Companion AI Bot Translation Partner */}
      {activeTab === 'companion' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left panel: configure user vs bot */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs">
              <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2">
                <span className="p-1.5 bg-[#000080]/5 text-[#000080] rounded-lg">
                  <Sparkles className="w-4 h-4" />
                </span>
                <span>Setup Conversation Partner</span>
              </h3>
 
              {/* Speaker Select */}
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                    Your Language (User)
                  </label>
                  <select
                    value={companionUserLanguage}
                    onChange={(e) => {
                      setCompanionUserLanguage(e.target.value);
                      if (e.target.value === companionBotLanguage) {
                        const remaining = INDIAN_LANGUAGES.find(l => l.code !== e.target.value);
                        if (remaining) setCompanionBotLanguage(remaining.code);
                      }
                      setCompanionMessages([]);
                    }}
                    className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-sm font-semibold focus:ring-1 focus:ring-[#000080] focus:outline-none"
                  >
                    {INDIAN_LANGUAGES.map(lang => (
                      <option key={`comp-user-${lang.code}`} value={lang.code}>
                        {lang.flag} &nbsp; {lang.name} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
 
                <div className="flex justify-center">
                  <button 
                    onClick={handleSwapCompanionLanguages}
                    className="p-2.5 bg-[#000080]/5 hover:bg-[#000080]/10 text-[#000080] border border-slate-200 text-slate-500 hover:text-slate-800 rounded-full cursor-pointer hover:rotate-180 transition-all duration-300 shadow-xs"
                    title="Swap roles"
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                </div>
 
                <div>
                  <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                    Bot Persona Native Language
                  </label>
                  <select
                    value={companionBotLanguage}
                    onChange={(e) => {
                      setCompanionBotLanguage(e.target.value);
                      if (e.target.value === companionUserLanguage) {
                        const remaining = INDIAN_LANGUAGES.find(l => l.code !== e.target.value);
                        if (remaining) setCompanionUserLanguage(remaining.code);
                      }
                      setCompanionMessages([]);
                    }}
                    className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-sm font-semibold focus:ring-1 focus:ring-[#000080] focus:outline-none"
                  >
                    {INDIAN_LANGUAGES.map(lang => (
                      <option key={`comp-bot-${lang.code}`} value={lang.code}>
                        {lang.flag} &nbsp; {lang.name} ({lang.nativeName})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
 
              {/* Bot Details Bio Card */}
              <div className="mt-5 p-4 bg-[#000080]/5 border border-[#000080]/10 rounded-2xl">
                <span className="text-[10px] uppercase font-black text-[#000080] tracking-widest block">Bot Persona Description</span>
                <p className="text-xs text-slate-700 mt-1.5 leading-relaxed font-medium">
                  The bridge bot acts as <strong>{companionBotLangObj.name} Companion</strong>, {companionBotLangObj.botPersona}. Speak in {companionUserLangObj.name}, and direct audio responses play natively.
                </p>
                <div className="mt-3 flex gap-1">
                  <span className="w-2 h-2 rounded-full bg-[#FF9933]"></span>
                  <span className="w-2 h-2 rounded-full bg-[#000080]"></span>
                  <span className="w-2 h-2 rounded-full bg-[#138808]"></span>
                </div>
              </div>
            </div>
 
            {/* Quick Phrase Taps for fast offline tests */}
            <div className="bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs">
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-3 flex items-center justify-between">
                <span>Fast Sample Taps ({companionUserLangObj.name})</span>
              </h4>
              <div className="flex flex-col gap-2">
                {companionUserLangObj.samples.map((phrase, idx) => (
                  <button
                    key={`comp-quick-${idx}`}
                    onClick={() => handleQuickTap(phrase, 'companion')}
                    className="w-full text-left p-3 text-xs text-slate-700 bg-slate-50 hover:bg-[#FF9933]/10 hover:text-slate-900 border border-slate-100 hover:border-[#FF9933]/30 rounded-xl transition-all cursor-pointer font-bold leading-relaxed"
                  >
                    "{phrase}"
                  </button>
                ))}
              </div>
            </div>
          </div>
 
          {/* Right chat screen */}
          <div className="lg:col-span-8 flex flex-col h-[580px] bg-white border border-slate-200/60 rounded-3xl overflow-hidden shadow-xs">
            {/* Companion screen header */}
            <div className="bg-[#000080]/5 border-b border-slate-200/50 p-5 flex justify-between items-center">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#000080] text-white font-display font-bold flex items-center justify-center rounded-2xl shadow-sm text-sm border-2 border-white uppercase italic">
                  {companionUserLangObj.code.slice(0, 2)}
                </div>
                <div>
                  <h4 className="text-sm font-black text-[#000080] uppercase tracking-wide">
                    Live Conversational Orb: {companionUserLangObj.name} &harr; {companionBotLangObj.name}
                  </h4>
                  <p className="text-[11px] text-slate-500 font-medium">Automatic phoneme-voice synthesis adaptive rules active</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 text-[10px] bg-[#138808] text-white font-bold tracking-widest rounded-full uppercase">
                  {companionBotLangObj.flag} Bot Active
                </span>
              </div>
            </div>
 
            {/* Conversation list */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F7F4EF]/25">
              {companionMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div 
                    key={msg.id} 
                    className={`flex flex-col max-w-[85%] ${isUser ? 'ml-auto items-end' : 'mr-auto items-start'}`}
                  >
                    {/* Speaker Header */}
                    <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5 px-1 flex items-center gap-1.5">
                      <span>{msg.senderName}</span>
                      <span>&bull;</span>
                      <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    </span>
 
                    {/* Speech Bubble Container */}
                    <div className={`p-5 rounded-3xl border shadow-xs ${
                      isUser 
                        ? 'bg-[#FF9933] border-[#FF9933] text-white rounded-tr-none shadow-md shadow-[#FF9933]/10' 
                        : 'bg-white border-slate-200/80 text-slate-800 rounded-tl-none'
                    }`}>
                      {/* Audio Play Trigger button */}
                      <div className="flex justify-between items-start gap-5 mb-1.5">
                        <p className={`text-base font-medium leading-relaxed italic ${isUser ? 'text-white' : 'text-slate-900'}`}>
                          "{msg.originalText}"
                        </p>
                        <button
                          onClick={() => speakText(msg.originalText, msg.originalLanguage, msg.id)}
                          className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                            currentlyPlayingAudio === msg.id 
                              ? 'bg-red-500 text-white animate-pulse' 
                              : isUser ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-100 hover:bg-[#000080]/10 text-[#000080]'
                          }`}
                          title="Listen to native voice translation"
                        >
                          <Volume2 className="w-4 h-4" />
                        </button>
                      </div>
 
                      {/* Bridge Translated Bubble Subtitle */}
                      <div className={`pt-3 mt-3 border-t text-[13px] leading-relaxed ${
                        isUser 
                          ? 'border-white/20 text-orange-50' 
                          : 'border-slate-100 text-slate-500 font-medium'
                      }`}>
                        <div className="flex justify-between items-start gap-4">
                          <p>
                            <span className="font-black uppercase text-[10px] tracking-wider mr-1.5 opacity-80">
                              Translated:
                            </span> {msg.translatedText}
                          </p>
                          <button
                            onClick={() => speakText(msg.translatedText, msg.translatedLanguage, `${msg.id}-trans`)}
                            className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                              currentlyPlayingAudio === `${msg.id}-trans` 
                                ? 'bg-red-500 text-white' 
                                : isUser ? 'text-white/60 hover:text-white' : 'text-slate-400 hover:text-[#000080]'
                            }`}
                            title="Play translated dialect voice"
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
 
              {/* Interim Real-time Transcript Wave */}
              {isRecognizing && activeMicUser === 'companion-user' && interimTranscript && (
                <div className="flex flex-col max-w-[80%] ml-auto items-end animate-pulse">
                  <div className="p-4 bg-white border border-[#FF9933]/50 text-slate-800 rounded-3xl rounded-tr-none shadow-sm">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF9933] animate-pulse"></span>
                      <span className="font-mono text-[10px] font-black uppercase text-[#FF9933]">🎙️ Capturing:</span>
                    </div>
                    <p className="text-sm font-medium italic">"{interimTranscript}"</p>
                  </div>
                </div>
              )}
 
              <div ref={companionEndRef} />
            </div>
 
            {/* Bottom active voice controls */}
            <div className="p-5 bg-white border-t border-slate-200/50">
              <div className="flex flex-col md:flex-row gap-4 items-center">
                
                {/* Voice Record trigger spacer */}
                <div className="relative">
                  {isRecognizing && activeMicUser === 'companion-user' && (
                    <div className="absolute -inset-2.5 rounded-full bg-[#000080]/15 animate-ripple"></div>
                  )}
                  <button
                    onClick={() => {
                      if (isRecognizing && activeMicUser === 'companion-user') {
                        stopRecording();
                      } else {
                        startRecording('companion-user', companionUserLangObj.code);
                      }
                    }}
                    className={`relative z-10 w-20 h-20 flex items-center justify-center rounded-full shadow-lg cursor-pointer transition-all duration-300 group hover:scale-105 ${
                      isRecognizing && activeMicUser === 'companion-user'
                        ? 'bg-red-500 text-white'
                        : 'bg-[#000080] text-white hover:opacity-90'
                    }`}
                  >
                    <div className="absolute inset-0 rounded-full border-4 border-white/20 scale-105 group-hover:scale-110 transition-all"></div>
                    {isRecognizing && activeMicUser === 'companion-user' ? (
                      <MicOff className="w-8 h-8" />
                    ) : (
                      <Mic className="w-8 h-8 animate-pulse" />
                    )}
                  </button>
                </div>
 
                <div className="flex-1 w-full text-center md:text-left">
                  <div className="flex items-center gap-2 justify-center md:justify-start">
                    <h5 className="text-sm font-black text-slate-800 uppercase tracking-widest">
                      {isRecognizing && activeMicUser === 'companion-user' ? 'Capturing Dialect Voice...' : 'TAP MICROPHONE TO SPEAK'}
                    </h5>
                    {isRecognizing && activeMicUser === 'companion-user' && (
                      <div className="h-4 flex items-end gap-0.5">
                        <span className="w-1 h-2 bg-[#FF9933] rounded-full animate-voice-bar" style={{ animationDelay: '0.1s' }}></span>
                        <span className="w-1 h-4 bg-[#000080] rounded-full animate-voice-bar" style={{ animationDelay: '0.3s' }}></span>
                        <span className="w-1 h-3 bg-[#138808] rounded-full animate-voice-bar" style={{ animationDelay: '0.5s' }}></span>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 mt-1.5 font-medium leading-relaxed">
                    Say words in {companionUserLangObj.name} clearly. Our Vibrant translation core converts & speaks responses via Google synthesize natively in {companionBotLangObj.name}!
                  </p>
                </div>
 
                {/* Manual Text Fallback Row */}
                <form 
                  onSubmit={handleManualSubmitCompanion}
                  className="w-full md:w-auto flex-1 flex gap-2"
                >
                  <input
                    type="text"
                    value={manualInputCompanion}
                    onChange={(e) => setManualInputCompanion(e.target.value)}
                    placeholder={`Type in ${companionUserLangObj.name} directly if quiet...`}
                    className="flex-1 bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 text-xs px-3 py-3 rounded-xl font-semibold focus:ring-1 focus:ring-[#000080] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!manualInputCompanion.trim()}
                    className="p-3 bg-[#000080] hover:opacity-90 disabled:opacity-40 text-white rounded-xl transition-all cursor-pointer flex-shrink-0 font-bold"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Duo Local Bridge Tabletop */}
      {activeTab === 'duo' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Settings Column */}
          <div className="lg:col-span-4 bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs h-fit space-y-5">
            <div className="flex items-center gap-2 pb-1">
              <span className="p-1.5 bg-[#000080]/5 text-[#000080] rounded-lg">
                <Layers className="w-4 h-4" />
              </span>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
                Setup Local Duo Bridge
              </h3>
            </div>
 
            {/* Config Box selectors */}
            <div className="space-y-4">
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Language Speaker A (Left)
                </label>
                <select
                  value={config.userALanguage}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, userALanguage: e.target.value }));
                    setDuoMessages([]);
                  }}
                  className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold focus:ring-1 focus:ring-[#000080] focus:outline-none"
                >
                  {INDIAN_LANGUAGES.map(lang => (
                    <option key={`duo-a-${lang.code}`} value={lang.code}>
                      {lang.flag} &nbsp; {lang.name} ({lang.nativeName})
                    </option>
                  ))}
                </select>
              </div>
 
              <div className="flex justify-center py-0.5">
                <button
                  onClick={handleSwapDuoLanguages}
                  className="p-2 bg-[#000080]/5 hover:bg-[#000080]/10 text-[#000080] rounded-lg cursor-pointer transition-all"
                  title="Swap dialects"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
              </div>
 
              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                  Language Speaker B (Right)
                </label>
                <select
                  value={config.userBLanguage}
                  onChange={(e) => {
                    setConfig(prev => ({ ...prev, userBLanguage: e.target.value }));
                    setDuoMessages([]);
                  }}
                  className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-xs font-bold focus:ring-1 focus:ring-[#000080] focus:outline-none"
                >
                  {INDIAN_LANGUAGES.map(lang => (
                    <option key={`duo-b-${lang.code}`} value={lang.code}>
                      {lang.flag} &nbsp; {lang.name} ({lang.nativeName})
                    </option>
                  ))}
                </select>
              </div>
            </div>
 
            <div className="pt-4 border-t border-slate-200/50 space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#000080]">How to use (Tabletop mode):</span>
              <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                Place the device on a tabletop between two speakers. User A taps the <strong>saffron microphone</strong> to speak, while User B taps the <strong>green microphone</strong>. Translation runs with high-fidelity accuracy, outputting audio and chat bubbles.
              </p>
            </div>
          </div>
 
          {/* Conversation Screen Workspace */}
          <div className="lg:col-span-8 flex flex-col h-[600px] bg-white border border-slate-200/60 rounded-3xl overflow-hidden shadow-xs">
            {/* Split Panel Header */}
            <div className="bg-[#000080]/5 border-b border-slate-200/50 px-5 py-4 flex justify-between items-center">
              <span className="text-xs font-black text-[#000080] uppercase tracking-widest">
                🗣️ LIVE TRANSLATION LOG
              </span>
              <span className="text-xs text-[#138808] font-bold bg-[#138808]/10 px-2.5 py-1 rounded-full uppercase">
                {userALangObj.name} &larr;&rarr; {userBLangObj.name}
              </span>
            </div>
 
            {/* Scrollable messages area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F7F4EF]/25">
              {duoMessages.map((msg) => {
                const isA = msg.sender === 'user-a';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col max-w-[80%] ${isA ? 'mr-auto items-start' : 'ml-auto items-end'}`}
                  >
                    <span className="text-[10px] text-gray-400 font-bold uppercase mb-1 px-1 tracking-wider">
                      {isA ? `Speaker A (${userALangObj.name})` : `Speaker B (${userBLangObj.name})`}
                    </span>
                    
                    <div className={`p-4 rounded-2xl border ${
                      isA 
                        ? 'bg-white border-slate-200 text-slate-800 rounded-tl-none shadow-xs' 
                        : 'bg-[#000080] border-[#000080] text-white rounded-tr-none shadow-xs'
                    }`}>
                      {/* Audio Play original text */}
                      <div className="flex justify-between items-start gap-4">
                        <p className={`text-sm font-semibold italic ${isA ? 'text-slate-800' : 'text-slate-50'}`}>
                          "{msg.originalText}"
                        </p>
                        <button
                          onClick={() => speakText(msg.originalText, msg.originalLanguage, msg.id)}
                          className={`p-1.5 rounded-lg transition-colors ${
                            currentlyPlayingAudio === msg.id 
                              ? 'bg-red-500 text-white' 
                              : isA ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-white/10 text-slate-200'
                          }`}
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
 
                      {/* Line break translation subtitle */}
                      <div className={`mt-2.5 pt-2.5 border-t text-xs leading-relaxed ${
                        isA ? 'border-slate-100 text-slate-500' : 'border-[#000080]/30 text-slate-200'
                      }`}>
                        <div className="flex justify-between items-start gap-3">
                          <p>
                            <span className="font-extrabold opacity-75 mr-1 uppercase text-[9px] tracking-wider">Converted:</span> 
                            {msg.translatedText}
                          </p>
                          <button
                            onClick={() => speakText(msg.translatedText, msg.translatedLanguage, `${msg.id}-trans`)}
                            className={`p-1.5 rounded-lg transition-colors ${
                              currentlyPlayingAudio === `${msg.id}-trans` 
                                ? 'bg-red-500 text-white' 
                                : isA ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-white/10 text-slate-200'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
 
              {/* Duo interim loader transcript */}
              {isRecognizing && (activeMicUser === 'user-a' || activeMicUser === 'user-b') && interimTranscript && (
                <div className={`flex flex-col max-w-[80%] ${activeMicUser === 'user-a' ? 'mr-auto' : 'ml-auto items-end'} animate-pulse`}>
                  <div className="p-3 bg-white border border-[#FF9933]/50 text-slate-800 text-xs rounded-2xl font-mono shadow-xs">
                    🎙️ Listening: "{interimTranscript}"
                  </div>
                </div>
              )}
 
              <div ref={duoEndRef} />
            </div>
 
            {/* Split speak cards at the bottom */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-t border-slate-200 bg-white">
              {/* Speaker A Speak block */}
              <div className="p-5 border-r border-slate-100 flex flex-col justify-between hover:bg-slate-50/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#FF9933]/10 text-[#FF9933] rounded-full text-xs font-black">
                    <span>A</span>
                    <span>&bull;</span>
                    <span>{userALangObj.name} ({userALangObj.nativeName})</span>
                  </span>
                </div>
 
                {/* Speaker A quick tap phrase samples */}
                <div className="mb-4">
                  <span className="text-[9px] uppercase font-black text-gray-400 block mb-1.5">Quick Speak Taps:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {userALangObj.samples.slice(0, 2).map((s, i) => (
                      <button
                        key={`sample-a-${i}`}
                        onClick={() => handleQuickTap(s, 'user-a')}
                        className="text-[10px] bg-[#F7F4EF]/40 border border-slate-200 hover:border-[#FF9933] px-2.5 py-1 text-slate-700 rounded-lg font-bold transition duration-150 cursor-pointer text-left"
                      >
                        "{s}"
                      </button>
                    ))}
                  </div>
                </div>
 
                {/* Mic + manual input form A */}
                <form onSubmit={handleManualSubmitA} className="flex gap-2 items-center">
                  <div className="relative">
                    {isRecognizing && activeMicUser === 'user-a' && (
                      <div className="absolute -inset-1.5 rounded-full bg-[#FF9933]/15 animate-ripple"></div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isRecognizing && activeMicUser === 'user-a') {
                          stopRecording();
                        } else {
                          startRecording('user-a', userALangObj.code);
                        }
                      }}
                      className={`relative z-10 w-12 h-12 flex items-center justify-center rounded-full shadow-sm cursor-pointer transition-all duration-300 ${
                        isRecognizing && activeMicUser === 'user-a'
                          ? 'bg-red-500 text-white'
                          : 'bg-[#FF9933] text-white hover:opacity-90'
                      }`}
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                  </div>
 
                  <input
                    type="text"
                    value={manualInputUserA}
                    onChange={(e) => setManualInputUserA(e.target.value)}
                    placeholder={`Type in ${userALangObj.name}...`}
                    className="flex-1 min-w-0 bg-[#F7F4EF]/30 border border-slate-200 text-slate-800 text-xs px-3 py-2.5 rounded-xl font-semibold focus:outline-none focus:ring-1 focus:ring-[#FF9933]"
                  />
                  <button
                    type="submit"
                    disabled={!manualInputUserA.trim()}
                    className="p-2.5 bg-[#000080] hover:opacity-90 disabled:opacity-40 text-white rounded-xl cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
 
              {/* Speaker B Speak block */}
              <div className="p-5 flex flex-col justify-between hover:bg-slate-50/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#138808]/10 text-[#138808] rounded-full text-xs font-black">
                    <span>B</span>
                    <span>&bull;</span>
                    <span>{userBLangObj.name} ({userBLangObj.nativeName})</span>
                  </span>
                </div>
 
                {/* Speaker B quick tap phrase samples */}
                <div className="mb-4">
                  <span className="text-[9px] uppercase font-black text-gray-400 block mb-1.5">Quick Speak Taps:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {userBLangObj.samples.slice(0, 2).map((s, i) => (
                      <button
                        key={`sample-b-${i}`}
                        onClick={() => handleQuickTap(s, 'user-b')}
                        className="text-[10px] bg-[#F7F4EF]/40 border border-slate-200 hover:border-[#138808] px-2.5 py-1 text-slate-700 rounded-lg font-bold transition duration-150 cursor-pointer text-left"
                      >
                        "{s}"
                      </button>
                    ))}
                  </div>
                </div>
 
                {/* Mic + manual input form B */}
                <form onSubmit={handleManualSubmitB} className="flex gap-2 items-center">
                  <div className="relative">
                    {isRecognizing && activeMicUser === 'user-b' && (
                      <div className="absolute -inset-1.5 rounded-full bg-[#138808]/15 animate-ripple"></div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        if (isRecognizing && activeMicUser === 'user-b') {
                          stopRecording();
                        } else {
                          startRecording('user-b', userBLangObj.code);
                        }
                      }}
                      className={`relative z-10 w-12 h-12 flex items-center justify-center rounded-full shadow-sm cursor-pointer transition-all duration-300 ${
                        isRecognizing && activeMicUser === 'user-b'
                          ? 'bg-red-500 text-white'
                          : 'bg-[#138808] text-white hover:opacity-90'
                      }`}
                    >
                      <Mic className="w-5 h-5" />
                    </button>
                  </div>
 
                  <input
                    type="text"
                    value={manualInputUserB}
                    onChange={(e) => setManualInputUserB(e.target.value)}
                    placeholder={`Type in ${userBLangObj.name}...`}
                    className="flex-1 min-w-0 bg-[#F7F4EF]/30 border border-slate-200 text-slate-800 text-xs px-3 py-2.5 rounded-xl font-semibold focus:outline-none focus:ring-1 focus:ring-[#138808]"
                  />
                  <button
                    type="submit"
                    disabled={!manualInputUserB.trim()}
                    className="p-2.5 bg-[#000080] hover:opacity-90 disabled:opacity-40 text-white rounded-xl cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
