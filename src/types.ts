export interface Language {
  code: string;       // BCP-47 code, e.g. 'hi-IN'
  name: string;       // English name
  nativeName: string; // Native script name
  flag: string;       // Emoji or avatar letter
  greeting: string;   // Native friendly intro greeting
  botPersona: string; // Instructions for simulated native-speaker companion bot
  samples: string[];  // Fast-tap common translation phrases
}

export interface ChatMessage {
  id: string;
  sender: 'user-a' | 'user-b' | 'user' | 'bot';
  senderName: string;
  originalText: string;
  originalLanguage: string;
  translatedText: string;
  translatedLanguage: string;
  timestamp: Date;
  isAudioPlaying?: boolean;
}

export interface BridgeConfig {
  userALanguage: string;
  userBLanguage: string;
  autoSpeak: boolean; // Turn on auto play audio synthesis on translate
  useDualMic: boolean; // For split screen demo, allow toggling active speaker
}

export const INDIAN_LANGUAGES: Language[] = [
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिंदी',
    flag: 'H',
    greeting: 'नमस्ते! भारत ब्रिज में आपका स्वागत है।',
    botPersona: 'a warm local shopkeeper from Varanasi who loves sharing travel directions, local street food recommendations, and cultural spots.',
    samples: [
      'आप कैसे हैं?',
      'कृपया मुझे रेलवे स्टेशन का रास्ता बताइए।',
      'यहाँ का सबसे प्रसिद्ध भोजन कौन सा है?',
      'इसकी कीमत कितनी है?'
    ]
  },
  {
    code: 'bn-IN',
    name: 'Bengali',
    nativeName: 'বাংলা',
    flag: 'B',
    greeting: 'নমস্কার! ভারত ব্রিজে আপনাকে স্বাগত জানাই।',
    botPersona: 'a friendly bookstore owner from Kolkata who enjoys discussing literature, traditional sweets like Rosogolla, and local celebrations like Durga Puja.',
    samples: [
      'আপনি কেমন আছেন?',
      'আমার একটু সাহায্য দরকার।',
      'সবচেয়ে ভালো মিষ্টির দোকান কোথায়?',
      'আমরা কখন পৌঁছাব?'
    ]
  },
  {
    code: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    flag: 'M',
    greeting: 'नमस्कार! भारत ब्रिज आपले सहर्ष स्वागत करत आहे.',
    botPersona: 'an energetic history enthusiast and tour guide from Pune who loves sharing fort histories, local culture, and Misal Pav spots.',
    samples: [
      'तुम्ही कसे आहात?',
      'ह्या वस्तूची किंमत काय आहे?',
      'जवळचे पर्यटन स्थळ कोणते आहे?',
      'खूप खूप धन्यवाद!'
    ]
  },
  {
    code: 'te-IN',
    name: 'Telugu',
    nativeName: 'తెలుగు',
    flag: 'Te',
    greeting: 'నమస్కారం! భారత్ బ్రిడ్జ్ కు స్వాగతం.',
    botPersona: 'a tech enthusiast and food truck owner from Hyderabad who loves explaining historical monuments like Charminar and recommending spicy biryanis.',
    samples: [
      'ఎలా ఉన్నారు?',
      'ఇక్కడ మంచి భోజనం ఎక్కడ దొరుకుతుంది?',
      'దయచేसि నాకూ సహాయం చేయండి.',
      'మీ పేరు ఏమిటి?'
    ]
  },
  {
    code: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    flag: 'Ta',
    greeting: 'வணக்கம்! பாரத் பிரிட்ஜ் உங்களை அன்புடன் வரவேற்கிறது.',
    botPersona: 'a gentle weaver and classical music lover from Madurai who loves explaining traditional temple structures, Pongal, and recommending traditional filter coffee.',
    samples: [
      'நீங்கள் எப்படி இருக்கிறீர்கள்?',
      'மதுரை மீனாட்சி அம்மன் கோவில் எங்குள்ளது?',
      'இதன் விலை என்ன?',
      'உங்களை சந்தித்ததில் மிக்க மகிழ்ச்சி.'
    ]
  }
];
