import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

dotenv.config();

// Lazy initialize client helper to prevent startup crashes when keys are empty
let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key || key === "MY_GEMINI_API_KEY") {
      throw new Error("GEMINI_API_KEY environment variable is not defined or is a placeholder");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Parser middleware
  app.use(express.json());

  // API endpoints
  app.get("/api/health", (req, res) => {
    res.json({ 
      status: "ok", 
      time: new Date().toISOString(),
      apiKeyConfigured: !!process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== "MY_GEMINI_API_KEY"
    });
  });

  // Post route for Translate
  app.post("/api/translate", async (req: any, res: any) => {
    const { text, fromLanguage, toLanguage } = req.body;
    if (!text || !fromLanguage || !toLanguage) {
      return res.status(400).json({ error: "Missing required fields: text, fromLanguage, toLanguage" });
    }

    try {
      const gAI = getAiClient();
      const response = await gAI.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `Translate the following speech transcript from ${fromLanguage} to ${toLanguage}. 
It was spoken aloud, so make the translation natural, clear, and highly conversational.
Avoid overly formal or literary phrasing; match the informal or standard speaking style of modern conversation.
Provide ONLY the translated text. Do not add any explanations, translator commentary, quotes, or markdown format.

Text to translate:
"${text}"`,
      });

      const translatedText = response.text?.trim() || "";
      res.json({ translatedText });
    } catch (error: any) {
      console.error("Error during translation:", error);
      res.status(500).json({ error: error.message || "Failed to process translation with Gemini AI" });
    }
  });

  // Post route for Companion chatbot response and auto-translation
  app.post("/api/chat-companion", async (req: any, res: any) => {
    const { message, userLanguage, companionLanguage } = req.body;
    if (!message || !userLanguage || !companionLanguage) {
      return res.status(400).json({ error: "Missing required fields: message, userLanguage, companionLanguage" });
    }

    try {
      const gAI = getAiClient();
      const prompt = `You are a friendly, conversational Indian citizen acting as a chat partner in the Bharat Bridge translation app.
You natively speak "${companionLanguage}" and live in India.
The user is speaking to you in "${userLanguage}". They just said: "${message}".

Generate a natural, polite, and brief (1 to 2 sentences max) next conversation reply in your native tongue of "${companionLanguage}". 
Keep it organic and engaging. Provide its direct, high-quality translation back into the user's language ("${userLanguage}").

Format your response strictly as a JSON object matching the requested schema.`;

      const response = await gAI.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          systemInstruction: "You are an expert dual-language dialogue simulator for Indian languages. Keep replies brief, warm, helpful, and concise (under 25 words) for audio playback.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { 
                type: Type.STRING, 
                description: "The response written directly in the companion's language" 
              },
              replyTranslated: { 
                type: Type.STRING, 
                description: "The exact response translated back to the user's native language" 
              }
            },
            required: ["reply", "replyTranslated"]
          }
        }
      });

      const jsonText = response.text?.trim() || "{}";
      const data = JSON.parse(jsonText);
      res.json(data);
    } catch (error: any) {
      console.error("Error in companion conversational bridge:", error);
      res.status(500).json({ error: error.message || "Failed to execute companion bridge task" });
    }
  });

  // Vite middleware setup
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite development middleware mounted");
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log("Serving static production assets from dist/");
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Bharat Bridge Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Critical error starting Bharat Bridge backend server:", error);
});
