import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, Send, ArrowLeftRight, Layers
} from 'lucide-react';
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
  const [userALanguage, setUserALanguage] = useState<string>('hi-IN');
  const [userBLanguage, setUserBLanguage] = useState<string>('ta-IN');
  const [duoMessages, setDuoMessages] = useState<ChatMessage[]>([]);
  
  // Input fields
  const [manualInputUserA, setManualInputUserA] = useState<string>('');
  const [manualInputUserB, setManualInputUserB] = useState<string>('');

  // Speech states
  const [isRecognizing, setIsRecognizing] = useState<boolean>(false);
  const [activeMicUser, setActiveMicUser] = useState<'user-a' | 'user-b' | null>(null);
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);

  // References
  const recognitionRef = useRef<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const userALangObj = INDIAN_LANGUAGES.find(l => l.code === userALanguage) || INDIAN_LANGUAGES[0];
  const userBLangObj = INDIAN_LANGUAGES.find(l => l.code === userBLanguage) || INDIAN_LANGUAGES[1];

  // Auto scroll logic
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [duoMessages]);

  // Set default welcome message trigger
  useEffect(() => {
    setDuoMessages([
      {
        id: 'welcome-1',
        sender: 'user-a',
        senderName: `A (${userALangObj.name})`,
        originalText: userALangObj.greeting,
        originalLanguage: userALangObj.code,
        translatedText: `Hello! Welcome as Speaker B. Start discussing. (Translated to ${userBLangObj.name})`,
        translatedLanguage: userBLangObj.code,
        timestamp: new Date()
      }
    ]);
  }, [userALanguage, userBLanguage]);

  const onStartSpeech = (messageId: string | null) => {
    setCurrentlyPlayingAudio(messageId);
  };

  const onEndSpeech = () => {
    setCurrentlyPlayingAudio(null);
  };

  const processDuoTranslation = async (speaker: 'user-a' | 'user-b', sourceText: string) => {
    if (!sourceText.trim()) return;

    onSetTranslating(true);
    onSetStatus('Translating dialogue stream...');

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
        throw new Error('Translation backend response status failure');
      }

      const { translatedText } = await response.json();

      const newMsg: ChatMessage = {
        id: `duo-msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        sender: speaker,
        senderName: speaker === 'user-a' ? `A (${fromLang.name})` : `B (${fromLang.name})`,
        originalText: sourceText,
        originalLanguage: fromLang.code,
        translatedText: translatedText || "Translation unavailable",
        translatedLanguage: toLang.code,
        timestamp: new Date()
      };

      setDuoMessages(prev => [...prev, newMsg]);

      if (autoSpeak && translatedText) {
        speakText(translatedText, toLang.code, newMsg.id, onStartSpeech, onEndSpeech);
      }
    } catch (err: any) {
      console.error('Duo conversion failed:', err);
      onSetError("Failed to convert native dialog. Double check network or your server API configurations.");
    } finally {
      onSetTranslating(false);
      onSetStatus('Ready');
    }
  };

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

  const handleSwapLanguages = () => {
    const temp = userALanguage;
    setUserALanguage(userBLanguage);
    setUserBLanguage(temp);
    setDuoMessages([]);
  };

  const handleQuickTap = (text: string, speaker: 'user-a' | 'user-b') => {
    processDuoTranslation(speaker, text);
  };

  // Web Speech API Capture Flow
  const startRecording = (speaker: 'user-a' | 'user-b', langCode: string) => {
    stopSpeaking();
    onSetError(null);
    setInterimTranscript('');

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      onSetError("Web Speech Recognition is not supported directly in this browser frame. Use Chrome, Safari, or Microsoft Edge or paste input.");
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
          onSetError("Microphone hardware access blocked. Enable permissions in your address bar or click 'Open in New Tab' to bypass iframe restrictions.");
        } else if (event.error === 'no-speech') {
          onSetError("No audio captured. Try talking louder or closer to your microphone hardware.");
        } else {
          onSetError(`Speech capture error: ${event.error}`);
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
    } catch (err: any) {
      console.error(err);
      onSetError("Failed to boot speech capture hardware.");
    }
  };

  const stopRecordingHand = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecognizing(false);
    setActiveMicUser(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in" id="duo-view-card">
      
      {/* Settings Grid */}
      <div className="lg:col-span-4 bg-white border border-slate-200/60 p-6 rounded-3xl shadow-xs h-fit space-y-5">
        <div className="flex items-center gap-2 pb-1">
          <span className="p-1.5 bg-[#000080]/5 text-[#000080] rounded-lg">
            <Layers className="w-4 h-4" />
          </span>
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider">
            Setup Local Duo Bridge
          </h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
              Language Speaker A (Left)
            </label>
            <select
              value={userALanguage}
              onChange={(e) => {
                setUserALanguage(e.target.value);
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
              onClick={handleSwapLanguages}
              className="p-2 bg-[#000080]/5 hover:bg-[#000080]/10 text-[#000080] rounded-lg cursor-pointer transition-all"
              title="Swap Speaker A & B dialects"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>
          </div>

          <div>
            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1.5">
              Language Speaker B (Right)
            </label>
            <select
              value={userBLanguage}
              onChange={(e) => {
                setUserBLanguage(e.target.value);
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
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#000080]">Tabletop instructions:</span>
          <p className="text-[11px] text-slate-600 leading-relaxed font-semibold">
            Place the screen between both speakers. Speaker A taps the <strong>saffron microphone</strong> to speak, and Speaker B taps the <strong>green microphone</strong>. Translation runs with high-fidelity accuracy, outputting active audio & chat log instantly.
          </p>
        </div>
      </div>

      {/* Conversation Area */}
      <div className="lg:col-span-8 flex flex-col h-[600px] bg-white border border-slate-200/60 rounded-3xl overflow-hidden shadow-xs">
        
        {/* Header strip */}
        <div className="bg-[#000080]/5 border-b border-slate-200/50 px-5 py-4 flex justify-between items-center">
          <span className="text-xs font-black text-[#000080] uppercase tracking-widest">
            🗣️ Live bidirectional log
          </span>
          <span className="text-xs text-[#138808] font-bold bg-[#138808]/10 px-2.5 py-1 rounded-full uppercase">
            {userALangObj.name} &larr;&rarr; {userBLangObj.name}
          </span>
        </div>

        {/* Scrollable Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F7F4EF]/25">
          {duoMessages.map((msg) => {
            const isA = msg.sender === 'user-a';
            return (
              <div
                key={msg.id}
                className={`flex flex-col max-w-[80%] ${isA ? 'mr-auto items-start' : 'ml-auto items-end'}`}
              >
                <span className="text-[10px] text-gray-400 font-bold uppercase mb-1.5 px-1 tracking-wider">
                  {isA ? `Speaker A (${userALangObj.name})` : `Speaker B (${userBLangObj.name})`}
                </span>
                
                <div className={`p-4 rounded-2xl border shadow-xs ${
                  isA 
                    ? 'bg-white border-slate-200 text-slate-800 rounded-tl-none' 
                    : 'bg-[#000080] border-[#000080] text-white rounded-tr-none'
                }`}>
                  <div className="flex justify-between items-start gap-4 mb-1">
                    <p className={`text-sm font-bold italic leading-relaxed ${isA ? 'text-slate-800' : 'text-slate-50'}`}>
                      "{msg.originalText}"
                    </p>
                    <button
                      onClick={() => speakText(msg.originalText, msg.originalLanguage, msg.id, onStartSpeech, onEndSpeech)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        currentlyPlayingAudio === msg.id 
                          ? 'bg-red-500 text-white animate-pulse' 
                          : isA ? 'hover:bg-slate-100 text-slate-400' : 'hover:bg-white/10 text-slate-200'
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className={`mt-2.5 pt-2.5 border-t text-xs leading-relaxed ${
                    isA ? 'border-slate-100 text-slate-500 font-medium' : 'border-[#000080]/30 text-slate-200 font-bold'
                  }`}>
                    <div className="flex justify-between items-start gap-3">
                      <p>
                        <span className="font-extrabold opacity-75 mr-1 uppercase text-[9px] tracking-wider">Converted:</span> 
                        {msg.translatedText}
                      </p>
                      <button
                        onClick={() => speakText(msg.translatedText, msg.translatedLanguage, `${msg.id}-trans`, onStartSpeech, onEndSpeech)}
                        className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                          currentlyPlayingAudio === `${msg.id}-trans` 
                            ? 'bg-red-500 text-white animate-pulse' 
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

          {/* Listening State */}
          {isRecognizing && interimTranscript && (
            <div className={`flex flex-col max-w-[80%] ${activeMicUser === 'user-a' ? 'mr-auto' : 'ml-auto items-end'} animate-pulse`}>
              <div className="p-3 bg-white border border-[#FF9933]/50 text-slate-800 text-xs rounded-2xl font-mono shadow-xs">
                🎙️ Listening: "{interimTranscript}"
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Action controls below panels */}
        <div className="grid grid-cols-1 md:grid-cols-2 border-t border-slate-200 bg-white">
          
          {/* Saffron block (User A) */}
          <div className="p-5 border-r border-slate-100 flex flex-col justify-between hover:bg-slate-50/20">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#FF9933]/15 text-[#FF9933] rounded-full text-xs font-black uppercase">
                <span>Speaker A</span>
                <span>&bull;</span>
                <span>{userALangObj.name}</span>
              </span>
            </div>

            <div className="mb-4">
              <span className="text-[9px] uppercase font-black text-gray-400 block mb-1.5">Quick speak taps:</span>
              <div className="flex flex-wrap gap-1.5">
                {userALangObj.samples.slice(0, 2).map((s, idx) => (
                  <button
                    key={`quick-a-${idx}`}
                    onClick={() => handleQuickTap(s, 'user-a')}
                    className="text-[10px] bg-[#F7F4EF]/45 border border-slate-200 hover:border-[#FF9933] px-2.5 py-1 text-slate-700 rounded-lg font-bold transition duration-150 cursor-pointer text-left"
                  >
                    "{s}"
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleManualSubmitA} className="flex gap-2 items-center">
              <div className="relative">
                {isRecognizing && activeMicUser === 'user-a' && (
                  <div className="absolute -inset-1 rounded-full bg-[#FF9933]/20 animate-ripple"></div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isRecognizing && activeMicUser === 'user-a') stopRecordingHand();
                    else startRecording('user-a', userALangObj.code);
                  }}
                  className={`w-11 h-11 flex items-center justify-center rounded-full shadow-sm cursor-pointer transition-all duration-300 ${
                    isRecognizing && activeMicUser === 'user-a' ? 'bg-red-500 text-white animate-bounce' : 'bg-[#FF9933] text-white hover:opacity-90'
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
                className="flex-1 bg-[#F7F4EF]/30 border border-slate-200 text-slate-800 text-xs px-3 py-2.5 rounded-xl font-bold focus:ring-1 focus:ring-[#FF9933] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualInputUserA.trim()}
                className="p-2.5 bg-[#000080] hover:opacity-95 disabled:opacity-40 text-white rounded-xl cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

          {/* Green block (User B) */}
          <div className="p-5 flex flex-col justify-between hover:bg-slate-50/20">
            <div className="flex items-center justify-between mb-3">
              <span className="inline-flex items-center gap-2 px-3 py-1 bg-[#138808]/15 text-[#138808] rounded-full text-xs font-black uppercase">
                <span>Speaker B</span>
                <span>&bull;</span>
                <span>{userBLangObj.name}</span>
              </span>
            </div>

            <div className="mb-4">
              <span className="text-[9px] uppercase font-black text-gray-400 block mb-1.5">Quick speak taps:</span>
              <div className="flex flex-wrap gap-1.5">
                {userBLangObj.samples.slice(0, 2).map((s, idx) => (
                  <button
                    key={`quick-b-${idx}`}
                    onClick={() => handleQuickTap(s, 'user-b')}
                    className="text-[10px] bg-[#F7F4EF]/45 border border-slate-200 hover:border-[#138808] px-2.5 py-1 text-slate-700 rounded-lg font-bold transition duration-150 cursor-pointer text-left"
                  >
                    "{s}"
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleManualSubmitB} className="flex gap-2 items-center">
              <div className="relative">
                {isRecognizing && activeMicUser === 'user-b' && (
                  <div className="absolute -inset-1 rounded-full bg-[#138808]/20 animate-ripple"></div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (isRecognizing && activeMicUser === 'user-b') stopRecordingHand();
                    else startRecording('user-b', userBLangObj.code);
                  }}
                  className={`w-11 h-11 flex items-center justify-center rounded-full shadow-sm cursor-pointer transition-all duration-300 ${
                    isRecognizing && activeMicUser === 'user-b' ? 'bg-red-500 text-white animate-bounce' : 'bg-[#138808] text-white hover:opacity-90'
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
                className="flex-1 bg-[#F7F4EF]/30 border border-slate-200 text-slate-800 text-xs px-3 py-2.5 rounded-xl font-bold focus:ring-1 focus:ring-[#138808] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!manualInputUserB.trim()}
                className="p-2.5 bg-[#000080] hover:opacity-95 disabled:opacity-40 text-white rounded-xl cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>

        </div>

      </div>

    </div>
  );
}
