import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, Send, Sparkles, MessageCircle, ArrowLeftRight
} from 'lucide-react';
import { ChatMessage, INDIAN_LANGUAGES } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

interface CompanionModeProps {
  autoSpeak: boolean;
  onSetStatus: (txt: string) => void;
  onSetTranslating: (val: boolean) => void;
  onSetError: (err: string | null) => void;
}

export default function CompanionMode({ 
  autoSpeak, 
  onSetStatus, 
  onSetTranslating, 
  onSetError 
}: CompanionModeProps) {
  const [companionUserLanguage, setCompanionUserLanguage] = useState<string>('mr-IN');
  const [companionBotLanguage, setCompanionBotLanguage] = useState<string>('hi-IN');
  const [companionMessages, setCompanionMessages] = useState<ChatMessage[]>([]);
  const [manualInputCompanion, setManualInputCompanion] = useState<string>('');
  
  // Speech capture states
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);

  // Ref references
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const userLangObj = INDIAN_LANGUAGES.find(l => l.code === companionUserLanguage) || INDIAN_LANGUAGES[0];
  const botLangObj = INDIAN_LANGUAGES.find(l => l.code === companionBotLanguage) || INDIAN_LANGUAGES[1];

  // Auto scroll messages
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [companionMessages]);

  // Handle default intro greetings comfortably
  useEffect(() => {
    setCompanionMessages([
      {
        id: 'welcome-bot',
        sender: 'bot',
        senderName: `Companion Bot (${botLangObj.name})`,
        originalText: botLangObj.greeting,
        originalLanguage: botLangObj.code,
        translatedText: `Hello! I am speaking natively in ${botLangObj.name}. Start chatting with me in ${userLangObj.name}, and Bharat Bridge will automatically convert our speech!`,
        translatedLanguage: userLangObj.code,
        timestamp: new Date()
      }
    ]);
  }, [companionUserLanguage, companionBotLanguage]);

  const onStartSpeech = (messageId: string | null) => {
    setCurrentlyPlayingAudio(messageId);
  };

  const onEndSpeech = () => {
    setCurrentlyPlayingAudio(null);
  };

  // Automated companion dialog trigger
  const processCompanionConversation = async (sourceText: string) => {
    onSetTranslating(true);
    onSetStatus('Bot is understanding & replying...');

    // Post immediate user bubble
    const userMsg: ChatMessage = {
      id: `comp-user-${Date.now()}`,
      sender: 'user',
      senderName: `You (${userLangObj.name})`,
      originalText: sourceText,
      originalLanguage: userLangObj.code,
      translatedText: sourceText,
      translatedLanguage: userLangObj.code,
      timestamp: new Date()
    };
    setCompanionMessages(prev => [...prev, userMsg]);

    try {
      const response = await fetch('/api/chat-companion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: sourceText,
          userLanguage: userLangObj.name,
          companionLanguage: botLangObj.name
        })
      });

      if (!response.ok) {
        throw new Error('Companion service backend offline');
      }

      const { reply, replyTranslated } = await response.json();

      const botMsg: ChatMessage = {
        id: `comp-bot-${Date.now()}`,
        sender: 'bot',
        senderName: `Bridge Bot (${botLangObj.name})`,
        originalText: reply || "...",
        originalLanguage: botLangObj.code,
        translatedText: replyTranslated || "...",
        translatedLanguage: userLangObj.code,
        timestamp: new Date()
      };

      setCompanionMessages(prev => [...prev, botMsg]);

      if (autoSpeak && reply) {
        speakText(reply, botLangObj.code, botMsg.id, onStartSpeech, onEndSpeech);
      }
    } catch (err: any) {
      console.error(err);
      const fallbackMsg = "नमस्ते! (Connection timed out or Speech Key is missing. Please review your secrets config.)";
      const botMsg: ChatMessage = {
        id: `comp-bot-fail-${Date.now()}`,
        sender: 'bot',
        senderName: `Bridge Bot (${botLangObj.name})`,
        originalText: fallbackMsg,
        originalLanguage: botLangObj.code,
        translatedText: "Hello! (Error receiving AI reply. Ensure your server GEMINI_API_KEY is configured.)",
        translatedLanguage: userLangObj.code,
        timestamp: new Date()
      };
      setCompanionMessages(prev => [...prev, botMsg]);
    } finally {
      onSetTranslating(false);
      onSetStatus('Ready');
    }
  };

  // Keyboard Submissions
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInputCompanion.trim()) return;
    processCompanionConversation(manualInputCompanion);
    setManualInputCompanion('');
  };

  const handleSwapRoles = () => {
    const prevUser = companionUserLanguage;
    setCompanionUserLanguage(companionBotLanguage);
    setCompanionBotLanguage(prevUser);
    setCompanionMessages([]);
  };

  const handleQuickTap = (text: string) => {
    processCompanionConversation(text);
  };

  // Native speech recognition engine
  const startSpeechCapture = () => {
    stopSpeaking();
    onSetError(null);
    setInterimTranscript('');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onSetError("Web Speech Recognition is not natively supported directly on this browser. Please use Google Chrome, Edge or Safari, or paste text in the typing fallback box.");
      return;
    }

    try {
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = true;
      rec.lang = userLangObj.code;

      rec.onstart = () => {
        setIsRecognizing(true);
        onSetStatus(`Listening to you in ${userLangObj.name}...`);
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
          processCompanionConversation(final);
          rec.stop();
        }
      };

      rec.onerror = (event: any) => {
        console.error('Speech recognition exception:', event.error);
        if (event.error === 'not-allowed') {
          onSetError("Microphone permissions denied. Click the camera/microphone icon in your address bar to enable mic access, or click 'Open in New Tab' to bypass iframe sandboxing.");
        } else if (event.error === 'no-speech') {
          onSetError("No audio signal detected. Make sure your microphone is unmuted and speak clearly.");
        } else {
          onSetError(`Speech recognition module alert: ${event.error}`);
        }
        setIsRecognizing(false);
      };

      rec.onend = () => {
        setIsRecognizing(false);
        onSetStatus('Ready');
      };

      recognitionRef.current = rec;
      rec.start();
    } catch (err: any) {
      console.error(err);
      onSetError("Microphone initialization failure. Check your system browser hardware permissions.");
    }
  };

  const stopSpeechCapture = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecognizing(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in" id="companion-view-card">
      
      {/* Left panel: configurations */}
      <div className="lg:col-span-4 flex flex-col gap-5">
        <div className="bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs">
          <h3 className="text-sm font-black text-slate-800 mb-4 flex items-center gap-2 uppercase tracking-wide">
            <span className="p-1.5 bg-[#000080]/5 text-[#000080] rounded-lg">
              <Sparkles className="w-4 h-4" />
            </span>
            <span>Conversation setup</span>
          </h3>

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
                className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-1 focus:ring-[#000080] focus:outline-none"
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
                onClick={handleSwapRoles}
                className="p-2.5 bg-[#000080]/5 hover:bg-[#000080]/10 text-[#000080] border border-slate-200 rounded-full cursor-pointer hover:rotate-180 transition-all duration-500 shadow-xs"
                title="Swap Speaker & Bot"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            <div>
              <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
                Bot Language (Companion)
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
                className="w-full bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 rounded-xl px-3 py-2.5 text-sm font-bold focus:ring-1 focus:ring-[#000080] focus:outline-none"
              >
                {INDIAN_LANGUAGES.map(lang => (
                  <option key={`comp-bot-${lang.code}`} value={lang.code}>
                    {lang.flag} &nbsp; {lang.name} ({lang.nativeName})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-5 p-4 bg-[#000080]/5 border border-[#000080]/10 rounded-2xl">
            <span className="text-[10px] uppercase font-black text-[#000080] tracking-widest block">Bot Profile Bio</span>
            <p className="text-xs text-slate-700 mt-1.5 leading-relaxed font-semibold">
              The companion is simulated as a native <strong>{botLangObj.name} speaker</strong>, {botLangObj.botPersona}
            </p>
            <div className="mt-3 flex gap-1.5">
              <span className="w-2.5 h-1 bg-[#FF9933] rounded-full"></span>
              <span className="w-2.5 h-1 bg-[#000080] rounded-full"></span>
              <span className="w-2.5 h-1 bg-[#138808] rounded-full"></span>
            </div>
          </div>
        </div>

        {/* Quick Speak templates */}
        <div className="bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs">
          <h4 className="text-xs font-black text-slate-700 uppercase tracking-widest mb-3">
            Quick Phrases in {userLangObj.name}
          </h4>
          <div className="flex flex-col gap-2">
            {userLangObj.samples.map((phrase, idx) => (
              <button
                key={`comp-quick-${idx}`}
                onClick={() => handleQuickTap(phrase)}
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
        
        {/* Chat Header */}
        <div className="bg-[#000080]/5 border-b border-slate-200/50 p-5 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <span className="p-2 bg-white rounded-xl text-lg font-black text-[#000080] border border-slate-100 uppercase italic">
              {userLangObj.code.slice(0, 2)}
            </span>
            <div>
              <h4 className="text-sm font-black text-[#000080] uppercase tracking-wide">
                Live Companion Chat Room
              </h4>
              <p className="text-[11px] text-slate-500 font-medium">Automatic script conversion and pronunciation triggers online</p>
            </div>
          </div>
          <span className="px-3 py-1 text-[10px] bg-[#138808] text-white font-black tracking-widest rounded-full uppercase">
            {botLangObj.flag} Companion Active
          </span>
        </div>

        {/* Messaging Box */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-[#F7F4EF]/25">
          {companionMessages.map((msg) => {
            const isUser = msg.sender === 'user';
            return (
              <div 
                key={msg.id} 
                className={`flex flex-col max-w-[85%] ${isUser ? 'ml-auto items-end' : 'mr-auto items-start'}`}
              >
                <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider mb-1.5 px-1 flex items-center gap-1.5">
                  <span>{msg.senderName}</span>
                  <span>&bull;</span>
                  <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                </span>

                <div className={`p-5 rounded-3xl border shadow-xs ${
                  isUser 
                    ? 'bg-[#FF9933] border-[#FF9933] text-white rounded-tr-none shadow-md shadow-[#FF9933]/15' 
                    : 'bg-white border-slate-200/85 text-slate-800 rounded-tl-none'
                }`}>
                  <div className="flex justify-between items-start gap-5 mb-1.5">
                    <p className={`text-sm font-bold leading-relaxed italic ${isUser ? 'text-white' : 'text-slate-900'}`}>
                      "{msg.originalText}"
                    </p>
                    <button
                      onClick={() => speakText(msg.originalText, msg.originalLanguage, msg.id, onStartSpeech, onEndSpeech)}
                      className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                        currentlyPlayingAudio === msg.id 
                          ? 'bg-red-500 text-white animate-pulse' 
                          : isUser ? 'bg-white/10 hover:bg-white/20 text-white' : 'bg-slate-100 hover:bg-[#000080]/10 text-[#000080]'
                      }`}
                      title="Speak native text"
                    >
                      <Volume2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className={`pt-3 mt-3 border-t text-[12.5px] leading-relaxed ${
                    isUser 
                      ? 'border-white/25 text-orange-50 font-medium' 
                      : 'border-slate-100 text-slate-500 font-bold'
                  }`}>
                    <div className="flex justify-between items-start gap-4">
                      <p>
                        <span className="font-extrabold uppercase text-[9.5px] tracking-wider mr-1.5 opacity-80">
                          Converted:
                        </span> {msg.translatedText}
                      </p>
                      <button
                        onClick={() => speakText(msg.translatedText, msg.translatedLanguage, `${msg.id}-trans`, onStartSpeech, onEndSpeech)}
                        className={`p-1.5 rounded-xl transition-all cursor-pointer ${
                          currentlyPlayingAudio === `${msg.id}-trans` 
                            ? 'bg-red-500 text-white' 
                            : isUser ? 'text-white/60 hover:text-white' : 'text-slate-400 hover:text-[#000080]'
                        }`}
                        title="Speak translated text"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Interim Wave */}
          {isRecognizing && interimTranscript && (
            <div className="flex flex-col max-w-[80%] ml-auto items-end animate-pulse">
              <div className="p-4 bg-white border border-[#FF9933]/50 text-slate-800 rounded-3xl rounded-tr-none shadow-sm">
                <div className="flex items-center gap-2 mb-1">
                  <span className="w-2 h-2 rounded-full bg-[#FF9933] animate-ping"></span>
                  <span className="font-mono text-[9px] font-black uppercase text-[#FF9933]">Capturing Sound:</span>
                </div>
                <p className="text-xs font-bold italic text-slate-700">"{interimTranscript}"</p>
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Input Dock */}
        <div className="p-5 bg-white border-t border-slate-200/50">
          <div className="flex flex-col md:flex-row gap-4 items-center">
            
            <div className="relative">
              {isRecognizing && (
                <div className="absolute -inset-2 rounded-full bg-[#FF9933]/20 animate-ripple"></div>
              )}
              <button
                onClick={() => {
                  if (isRecognizing) stopSpeechCapture();
                  else startSpeechCapture();
                }}
                className={`relative z-10 w-16 h-16 flex items-center justify-center rounded-full shadow-md cursor-pointer transition-all duration-300 ${
                  isRecognizing ? 'bg-red-500 text-white' : 'bg-[#000080] text-white hover:opacity-90'
                }`}
              >
                {isRecognizing ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              </button>
            </div>

            <div className="flex-1 w-full text-center md:text-left">
              <h5 className="text-xs font-black text-slate-800 uppercase tracking-widest leading-none">
                {isRecognizing ? 'AI Mic captures speech...' : 'Tap the microphone to speak'}
              </h5>
              <p className="text-[11px] text-slate-500 mt-1 font-medium leading-normal">
                Speak words in <strong>{userLangObj.name}</strong> out loud. The automated model converts and speaks back in <strong>{botLangObj.name}</strong> script.
              </p>
            </div>

            <form onSubmit={handleFormSubmit} className="w-full md:w-auto flex-1 flex gap-2">
              <input
                type="text"
                value={manualInputCompanion}
                onChange={(e) => setManualInputCompanion(e.target.value)}
                placeholder={`Type in ${userLangObj.name}...`}
                className="flex-1 bg-[#F7F4EF]/50 border border-slate-200 text-slate-800 text-xs px-3.5 py-3 rounded-xl font-bold focus:ring-1 focus:ring-[#000080] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualInputCompanion.trim()}
                className="p-3 bg-[#000080] hover:opacity-95 disabled:opacity-40 text-white rounded-xl transition-all cursor-pointer flex-shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

      </div>

    </div>
  );
}
