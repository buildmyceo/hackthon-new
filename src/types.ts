export interface Language {
  code: string;       // BCP-47 code, e.g. 'hi-IN'
  name: string;       // English name
  nativeName: string; // Native script name
  flag: string;       // Native script single character identifier or flag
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
    code: 'en-US',
    name: 'English',
    nativeName: 'English',
    flag: 'Aa',
    greeting: 'Hello! Welcome to BharatBridge AI.',
    botPersona: 'a polite assistant from Bengaluru who loves giving travel directions and suggesting authentic Indian cuisine.',
    samples: [
      'How are you?',
      'Please direct me to the local market.',
      'What is the price of this item?',
      'Thank you so much!'
    ]
  },
  {
    code: 'hi-IN',
    name: 'Hindi',
    nativeName: 'हिंदी',
    flag: 'हि',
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
    code: 'mr-IN',
    name: 'Marathi',
    nativeName: 'मराठी',
    flag: 'म',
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
    code: 'ta-IN',
    name: 'Tamil',
    nativeName: 'தமிழ்',
    flag: 'த',
    greeting: 'வணக்கம்! பாரத் பிரிட்ஜ் உங்களை அன்புடன் வரவேற்கிறது.',
    botPersona: 'a gentle weaver and classical music lover from Madurai who loves explaining traditional temple structures, Pongal, and recommending traditional filter coffee.',
    samples: [
      'நீங்கள் எப்படி இருக்கிறீர்கள்?',
      'மதுரை மீனாட்சி அம்மன் கோவில் எங்குள்ளது?',
      'இதன் விலை என்ன?',
      'உங்களை சந்தித்ததில் மிக்க மகிழ்ச்சி.'
    ]
  },
  {
    code: 'bho-IN',
    name: 'Bhojpuri',
    nativeName: 'भोजपुरी',
    flag: 'भ',
    greeting: 'प्रणाम! रउआ लोगन के भारत ब्रिज में स्वागत बा।',
    botPersona: 'a warm local elder from Patna who loves folk culture, traditional wheat-based Litti Chokha, and sharing local Bhojpuri sayings.',
    samples: [
      'रउआ कइसन बानी?',
      'तोहार नाम का ह?',
      'तनी हमार मदद करीं।',
      'ई सामान केतना के बा?'
    ]
  },
  {
    code: 'mai-IN',
    name: 'Maithili',
    nativeName: 'मैथिली',
    flag: 'मै',
    greeting: 'प्रणाम! अहाँक भारत ब्रिज में स्वागत अछि।',
    botPersona: 'a creative craftsperson from Mithila, Bihar who is passionate about traditional Madhubani painting (Mithila Art) and Bihar heritage.',
    samples: [
      'अहाँ केहन छी?',
      'अहाँक नाम की अछि?',
      'हमर सहायता करू।',
      'एकर दाम कतेक अछि?'
    ]
  }
];
