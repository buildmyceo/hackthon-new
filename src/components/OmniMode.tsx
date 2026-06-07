import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Volume2, Sparkles, Info
} from 'lucide-react';
import { INDIAN_LANGUAGES } from '../types';
import { speakText, stopSpeaking } from '../utils/speech';

interface OmniModeProps {
  autoSpeak: boolean;
  onSetStatus: (txt: string) => void;
  onSetTranslating: (val: boolean) => void;
  onSetError: (err: string | null) => void;
}

export default function OmniMode({ 
  autoSpeak, 
  onSetStatus, 
  onSetTranslating, 
  onSetError 
}: OmniModeProps) {
  
  // State variables
  const [isRecordingAudio, setIsRecordingAudio] = useState<boolean>(false);
  const [recordingDuration, setRecordingDuration] = useState<number>(0);
  const [detectedResult, setDetectedResult] = useState<{
    languagespoken: string;
    languageCode: string;
    transcription: string;
    confidence: number;
  } | null>(null);

  const [omniTargetLang, setOmniTargetLang] = useState<string>('hi-IN');
  const [omniTranslation, setOmniTranslation] = useState<string>('');
  const [isOmniTranslating, setIsOmniTranslating] = useState<boolean>(false);
  const [currentlyPlayingAudio, setCurrentlyPlayingAudio] = useState<string | null>(null);

  // Buffer references
  const mediaRecorderRef = useRef<any>(null);
  const audioChunksRef = useRef<any[]>([]);
  const timerRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const onStartSpeech = (messageId: string | null) => {
    setCurrentlyPlayingAudio(messageId);
  };

  const onEndSpeech = () => {
    setCurrentlyPlayingAudio(null);
  };

  const startVoiceRecording = async () => {
    stopSpeaking();
    onSetError(null);
    setDetectedResult(null);
    setOmniTranslation('');
    audioChunksRef.current = [];
    setRecordingDuration(0);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      onSetError("Media Recording is not supported in this browser layout sandbox. Please use Chrome, Safari or Edge, or open in a new browser tab.");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      
      let options = {};
      if (MediaRecorder.isTypeSupported('audio/webm')) {
        options = { mimeType: 'audio/webm' };
      } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
        options = { mimeType: 'audio/mp4' };
      } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
        options = { mimeType: 'audio/ogg' };
      }

      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event: any) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mediaRecorder.mimeType || 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await processVoiceDetection(audioBlob, mediaRecorder.mimeType || 'audio/webm');
      };

      mediaRecorder.start(250);
      setIsRecordingAudio(true);
      onSetStatus("Recording voice audio...");

      let secs = 0;
      timerRef.current = setInterval(() => {
        secs++;
        setRecordingDuration(secs);
        if (secs >= 8) { // Record for up to 8 seconds max
          stopVoiceRecording();
        }
      }, 1000);

    } catch (err: any) {
      console.error("Microphone capture startup failure:", err);
      onSetError("Failed to access your microphone. Please check system permissions or run directly in a new tab.");
    }
  };

  const stopVoiceRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecordingAudio(false);
    onSetStatus("Ready");
  };

  const processVoiceDetection = async (blob: Blob, mimeType: string) => {
    onSetTranslating(true);
    onSetStatus("Identifying speech dialect...");

    try {
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64data = (reader.result as string).split(',')[1];
        
        const response = await fetch('/api/detect-and-transcribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64: base64data,
            mimeType: mimeType
          })
        });

        if (!response.ok) {
          throw new Error("Voice identification engine offline");
        }

        const result = await response.json();
        setDetectedResult(result);

        if (autoSpeak && result.transcription) {
          speakText(result.transcription, result.languageCode, 'omni-detect-speech', onStartSpeech, onEndSpeech);
        }
      };
    } catch (err: any) {
      console.error("Dialect translation analysis error:", err);
      onSetError("AI Speech recognition session connection failed. Ensure your server GEMINI_API_KEY is configured.");
    } finally {
      onSetTranslating(false);
      onSetStatus("Ready");
    }
  };

  const handleOmniTranslateText = async (sourceText: string, fromLangName: string, targetLangCode: string) => {
    if (!sourceText) return;
    setIsOmniTranslating(true);
    
    const targetLangObj = INDIAN_LANGUAGES.find(l => l.code === targetLangCode);
    const targetLangName = targetLangObj ? targetLangObj.name : 'English';

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: sourceText,
          fromLanguage: fromLangName,
          toLanguage: targetLangName
        })
      });

      if (!response.ok) {
        throw new Error("Omni translate request failed");
      }

      const { translatedText } = await response.json();
      setOmniTranslation(translatedText);

      if (autoSpeak && translatedText) {
        speakText(translatedText, targetLangCode, 'omni-translation-speech', onStartSpeech, onEndSpeech);
      }
    } catch (e) {
      console.error("Omni translation step failed:", e);
      onSetError("Failed to trigger secondary translation step. Ensure key permissions are valid.");
    } finally {
      setIsOmniTranslating(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in" id="omni-view-card">
      {/* Omni Header Banner */}
      <div className="bg-[#000080]/5 border border-slate-200/60 p-6 rounded-3xl pb-7">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FF9933]/15 text-[#FF9933] rounded-full text-xs font-black uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5" /> High-Fidelity Audio Classifier
            </span>
            <h2 className="text-xl font-black text-slate-800 tracking-tight">
              Indian Language Voice Classifier & Transcriber
            </h2>
            <p className="text-slate-600 text-xs font-semibold max-w-2xl leading-relaxed">
              Hold or tap the recording orb. Talk in Hindi (हिंदी), Bengali (বাংলা), Marathi (मराठी), Tamil (தமிழ்), or Telugu (తెలుగు). The Gemini AI engine will parse your acoustic files, recognize your language, and transcribe the script instantly.
            </p>
          </div>
          
          <div className="flex items-center gap-2 bg-white border border-slate-200 px-4 py-2 rounded-2xl">
            <span className="w-2.5 h-2.5 rounded-full bg-[#138808] animate-pulse"></span>
            <span className="text-[10px] uppercase font-black text-slate-500 tracking-wider">5-Dialect Native Model</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column - Recording Workspace */}
        <div className="lg:col-span-5 bg-white border border-slate-200/60 p-6 rounded-3xl flex flex-col justify-between min-h-[460px] shadow-xs">
          <div>
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-2">
              Voice Capture Portal
            </h3>
            <p className="text-slate-500 text-[11px] leading-relaxed mb-6 font-semibold">
              We use state-of-the-art multi-channel recognition. Ensure your output speaker is enabled. Click the orb below to capture.
            </p>
          </div>

          {/* Master Pulse Orb */}
          <div className="flex-1 flex flex-col items-center justify-center py-6">
            {isRecordingAudio ? (
              <div className="relative flex items-center justify-center">
                {/* Pulsing ripples */}
                <div className="absolute w-44 h-44 rounded-full bg-[#FF9933]/10 animate-ping"></div>
                <div className="absolute w-36 h-36 rounded-full bg-[#FF9933]/15 animate-pulse"></div>
                
                <button 
                  onClick={stopVoiceRecording}
                  className="relative z-10 w-28 h-28 bg-[#FF9933] text-white rounded-full flex flex-col items-center justify-center shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer border-4 border-white"
                >
                  <MicOff className="w-8 h-8 animate-bounce" />
                  <span className="text-[10px] font-bold uppercase mt-1">STOP (8s)</span>
                </button>
              </div>
            ) : (
              <div className="relative flex items-center justify-center">
                <div className="absolute -inset-2.5 bg-gradient-to-tr from-[#FF9933] to-[#000080] rounded-full opacity-10 animate-pulse"></div>
                
                <button 
                  onClick={startVoiceRecording}
                  className="relative w-28 h-28 bg-gradient-to-br from-[#000080] to-[#FF9933] text-white rounded-full flex flex-col items-center justify-center shadow-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <Mic className="w-8 h-8 animate-pulse" />
                  <span className="text-[10px] font-black uppercase mt-1 tracking-wider">TAP TO SPEAK</span>
                </button>
              </div>
            )}

            {/* Duration counter / helper indicator */}
            <span className="text-xs font-black text-slate-700 mt-6 tracking-wide uppercase">
              {isRecordingAudio ? `Recording: ${recordingDuration}s (Max 8s)` : "READY TO LISTEN"}
            </span>
            
            {!isRecordingAudio && (
              <span className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-widest text-center max-w-[200px]">
                Saffron-Navy spectrum ready
              </span>
            )}
          </div>

          {/* Quick instructions indicator */}
          <div className="mt-4 pt-4 border-t border-slate-100 bg-[#F7F4EF]/25 p-3 rounded-2xl">
            <div className="flex gap-2 items-start">
              <Info className="w-4 h-4 text-[#000080] flex-shrink-0 mt-0.5" />
              <span className="text-[10px] text-slate-600 leading-normal font-semibold">
                Our dynamic base64 speech serializing pipes directly into Gemini to extract language tags & transcribe script characters model.
              </span>
            </div>
          </div>
        </div>

        {/* Right Column - Results, Metadata, Auto-Translations */}
        <div className="lg:col-span-7 bg-white border border-slate-200/60 p-6 rounded-3xl block shadow-xs min-h-[460px]">
          <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider mb-4">
            Linguistic Telemetry Log
          </h3>

          {/* NO RESULT PLACEHOLDER */}
          {!detectedResult && (
            <div className="h-[320px] border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-6 text-center bg-[#F7F4EF]/10">
              <div className="w-12 h-12 rounded-full bg-[#000080]/5 flex items-center justify-center text-[#000080] mb-3">
                <Sparkles className="w-5 h-5" />
              </div>
              <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider">Awaiting Audio Stream</h4>
              <p className="text-[11px] text-slate-500 max-w-sm mt-1.5 leading-relaxed font-semibold">
                Speak into the portal. The neural bridge calculates transcript strings and script characters dynamically.
              </p>
              
              <div className="mt-5 flex flex-wrap justify-center gap-1.5 max-w-md">
                {INDIAN_LANGUAGES.map(l => (
                  <span key={`omni-badge-${l.code}`} className="px-2.5 py-1 bg-slate-50 border border-slate-100/80 rounded-lg text-[10px] text-slate-600 font-bold">
                    {l.flag} {l.name}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* REAL SUCCESS DATA RESPONSE */}
          {detectedResult && (
            <div className="space-y-4 animate-fade-in">
              
              {/* Language Card Row */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F4EF]/40 border border-slate-200/50 p-4 rounded-2xl">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#000080] flex items-center justify-center text-white font-black text-sm shadow-xs">
                    {detectedResult.languagespoken.substring(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">Detected Spoken Tongue</span>
                    <h4 className="text-sm font-black text-[#000080] flex items-center gap-1.5 leading-none mt-0.5">
                      {detectedResult.languagespoken.toUpperCase()}
                      <span className="px-1.5 py-0.5 rounded bg-[#138808]/15 text-[#138808] text-[9.5px] font-black uppercase">
                        {detectedResult.languageCode}
                      </span>
                    </h4>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/70 py-1.5 px-3 rounded-xl flex items-center gap-1.5">
                  <span className="text-[9.5px] font-semibold text-gray-400 uppercase">Match Score:</span>
                  <span className="text-xs font-black text-[#138808]">
                    {(detectedResult.confidence * 100).toFixed(1)}%
                  </span>
                </div>
              </div>

              {/* Verbatim script transcription column */}
              <div className="bg-[#F7F4EF]/15 border border-slate-100 p-4 rounded-2xl space-y-2">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">
                    🗣️ Verbatim Script transcript
                  </span>
                  <button
                    onClick={() => speakText(detectedResult.transcription, detectedResult.languageCode, 'omni-detect-speech-play', onStartSpeech, onEndSpeech)}
                    className={`p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#000080] hover:bg-slate-50 transition-colors cursor-pointer ${
                      currentlyPlayingAudio === 'omni-detect-speech-play' ? 'bg-[#FF9933] text-white border-[#FF9933]' : ''
                    }`}
                    title="Speak Original Text"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-emerald-950 font-bold text-lg text-left leading-relaxed">
                  "{detectedResult.transcription}"
                </p>
              </div>

              {/* Secondary Translation Machine */}
              <div className="border border-slate-200/60 p-4 rounded-2xl space-y-3 bg-white">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-wider block">
                    Cross-Translate Transcription
                  </span>
                  
                  <div className="flex gap-2 items-center">
                    <select
                      value={omniTargetLang}
                      onChange={(e) => {
                        setOmniTargetLang(e.target.value);
                        setOmniTranslation('');
                      }}
                      className="bg-slate-50 border border-slate-200 text-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-bold focus:ring-1 focus:ring-[#FF9933] focus:outline-none"
                    >
                      {INDIAN_LANGUAGES.map(lang => (
                        <option key={`omni-target-${lang.code}`} value={lang.code}>
                          ↳ {lang.name} ({lang.nativeName})
                        </option>
                      ))}
                    </select>

                    <button
                      onClick={() => handleOmniTranslateText(detectedResult.transcription, detectedResult.languagespoken, omniTargetLang)}
                      disabled={isOmniTranslating}
                      className="px-3 py-1.5 bg-[#000080] text-white rounded-lg text-xs font-black hover:opacity-90 disabled:opacity-50 cursor-pointer"
                    >
                      {isOmniTranslating ? "Translating..." : "Translate"}
                    </button>
                  </div>
                </div>

                {omniTranslation && (
                  <div className="pt-2 bg-[#000080]/5 p-3 rounded-xl border border-dashed border-[#000080]/15 flex items-start justify-between gap-3 animate-fade-in">
                    <div className="space-y-1">
                      <span className="text-[9px] font-black text-[#000080]/60 uppercase tracking-wider block">Translated Script:</span>
                      <p className="text-xs font-bold text-slate-800 leading-relaxed text-left">
                        {omniTranslation}
                      </p>
                    </div>
                    <button
                      onClick={() => speakText(omniTranslation, omniTargetLang, 'omni-translate-speech-play', onStartSpeech, onEndSpeech)}
                      className={`p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:text-[#000080] hover:bg-slate-50 transition-colors cursor-pointer ${
                        currentlyPlayingAudio === 'omni-translate-speech-play' ? 'bg-[#FF9933] text-white border-[#FF9933]' : ''
                      }`}
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

            </div>
          )}

        </div>
      </div>
    </div>
  );
}
