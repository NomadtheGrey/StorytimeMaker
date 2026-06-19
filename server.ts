import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Initialize the Google GenAI SDK with server-side API Key
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

// Helper to handle client-safe errors
function handleError(res: express.Response, error: any, message: string) {
  console.error(`${message}:`, error);
  res.status(500).json({
    error: true,
    message: message,
    details: error.message || String(error)
  });
}

// Robust helper to perform Content Generation with automated retries and cascading fallbacks on 503/429
async function generateContentWithRetry(params: {
  model: string;
  contents: any;
  config?: any;
  retries?: number;
}) {
  const { model, contents, config, retries = 3 } = params;
  let attempt = 0;
  let currentModel = model;
  let delay = 1000; // start with 1000ms backoff

  while (attempt < retries) {
    try {
      console.log(`Calling Gemini API (Model: ${currentModel}, Attempt: ${attempt + 1}/${retries})...`);
      return await ai.models.generateContent({
        model: currentModel,
        contents,
        config,
      });
    } catch (err: any) {
      attempt++;
      console.error(`Attempt ${attempt} failed for model ${currentModel}:`, err.message || err);
      
      if (attempt >= retries) {
        throw err;
      }

      // Check if it's a 503, 429, or general resource limit/overloaded error info
      const isTransient = 
        err.status === 503 || 
        err.status === 429 || 
        (err.message && (
          err.message.includes("503") || 
          err.message.includes("429") || 
          err.message.toLowerCase().includes("demand") || 
          err.message.toLowerCase().includes("unavailable") || 
          err.message.toLowerCase().includes("exhausted") ||
          err.message.toLowerCase().includes("overloaded")
        ));

      // Handle model cascading fallbacks specifically for gemini-3.5-flash using modern, fully supported guidelines models
      if (model === "gemini-3.5-flash") {
        if (attempt === 1) {
          currentModel = "gemini-3.1-flash-lite";
        } else if (attempt === 2) {
          currentModel = "gemini-flash-latest";
        }
      }

      // Calculate backoff delay with jitter
      const waitTime = delay * Math.pow(2.2, attempt - 1) + Math.random() * 500;
      console.log(`Transient/Model error detected. Waiting ${Math.round(waitTime)}ms to retry with model: ${currentModel}...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
  }
  throw new Error("Generation failed after maximum retries");
}

/**
 * 1. STORY GENERATION ENDPOINT
 * Generates structured kid-friendly storybook pages with content & image prompts
 */
app.post("/api/generate-story", async (req, res) => {
  const { character, setting, genre, customPrompt, pagesCount } = req.body;

  try {
    let promptText = `Write an interactive children's storybook.
Primary Character: ${character}
Setting: ${setting}
Genre: ${genre}
Number of Pages: ${pagesCount || 5} (Each page should represent a logical scene in the story).
`;

    if (customPrompt) {
      promptText += `\nAdditional story ideas/prompts: ${customPrompt}\n`;
    }

    promptText += `
Each page must contain 2 to 3 engaging children-styled sentences.
For each page, also generate a detailed "imagePrompt" describing the illustration.
The "imagePrompt" should be rich in descriptive words, specifying the scene, characters present, colorful cartoon background, whimsy style, avoiding abstract words, so it is perfect for image generation.`;

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: "You are a world-class children's storyteller and book illustrator planning creative stories for kids under 8. You write fun, clean, optimistic adventures.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: "A fun, magical, kid-friendly title for the story."
            },
            pages: {
              type: Type.ARRAY,
              description: "The sequence of storybook pages.",
              items: {
                type: Type.OBJECT,
                properties: {
                  pageNumber: { type: Type.INTEGER },
                  text: { 
                    type: Type.STRING, 
                    description: "2-3 kid-friendly sentences forming a visual, magical narrative." 
                  },
                  imagePrompt: { 
                    type: Type.STRING, 
                    description: "Highly detailed, colorful description of the illustration for this page. Describe character actions, expressions, surroundings, using terms like 'vivid digital children's cartoon style, fairytale coloring, whimsical story element, cute characters, bright colors'." 
                  }
                },
                required: ["pageNumber", "text", "imagePrompt"]
              }
            }
          },
          required: ["title", "pages"]
        }
      }
    });

    const storyText = response.text;
    if (!storyText) {
      throw new Error("Empty response from story writing model");
    }

    const storyData = JSON.parse(storyText);
    res.json(storyData);
  } catch (error: any) {
    handleError(res, error, "Failed to generate storybook text");
  }
});

/**
 * 2. IMAGE ILLUSTRATION ENDPOINT
 * Generates high-quality drawings using gemini-3-pro-image-preview
 */
// Helper to generate a stunning, fully-themed dynamic vector SVG illustration when quota limits are exhausted
function generateFallbackSVG(prompt: string): string {
  // Seek matching emoji characters based on keywords in prompt text
  let emoji = "✨";
  const lowerPrompt = prompt.toLowerCase();
  
  if (lowerPrompt.includes("wizard") || lowerPrompt.includes("magic") || lowerPrompt.includes("spell") || lowerPrompt.includes("witch") || lowerPrompt.includes("cauldron")) {
    emoji = "🧙";
  } else if (lowerPrompt.includes("unicorn") || lowerPrompt.includes("pegasus") || lowerPrompt.includes("horse") || lowerPrompt.includes("pony")) {
    emoji = "🦄";
  } else if (lowerPrompt.includes("dragon") || lowerPrompt.includes("monster") || lowerPrompt.includes("beast") || lowerPrompt.includes("fire")) {
    emoji = "🐉";
  } else if (lowerPrompt.includes("dinosaur") || lowerPrompt.includes("dino") || lowerPrompt.includes("trex")) {
    emoji = "🦖";
  } else if (lowerPrompt.includes("space") || lowerPrompt.includes("rocket") || lowerPrompt.includes("star") || lowerPrompt.includes("planet") || lowerPrompt.includes("galaxy")) {
    emoji = "🚀";
  } else if (lowerPrompt.includes("cat") || lowerPrompt.includes("kitten") || lowerPrompt.includes("feline")) {
    emoji = "🐱";
  } else if (lowerPrompt.includes("dog") || lowerPrompt.includes("puppy") || lowerPrompt.includes("hound")) {
    emoji = "🐶";
  } else if (lowerPrompt.includes("bear") || lowerPrompt.includes("grizzly") || lowerPrompt.includes("teddy")) {
    emoji = "🐻";
  } else if (lowerPrompt.includes("fox") || lowerPrompt.includes("foxy") || lowerPrompt.includes("woodland")) {
    emoji = "🦊";
  } else if (lowerPrompt.includes("castle") || lowerPrompt.includes("palace") || lowerPrompt.includes("kingdom") || lowerPrompt.includes("royal")) {
    emoji = "🏰";
  } else if (lowerPrompt.includes("mermaid") || lowerPrompt.includes("ocean") || lowerPrompt.includes("sea") || lowerPrompt.includes("fish") || lowerPrompt.includes("submarine")) {
    emoji = "🧜‍♀️";
  } else if (lowerPrompt.includes("forest") || lowerPrompt.includes("jungle") || lowerPrompt.includes("woods") || lowerPrompt.includes("tree")) {
    emoji = "🌳";
  } else if (lowerPrompt.includes("fairy") || lowerPrompt.includes("pixie") || lowerPrompt.includes("sprite")) {
    emoji = "🧚";
  } else if (lowerPrompt.includes("robot") || lowerPrompt.includes("bot") || lowerPrompt.includes("cyborg") || lowerPrompt.includes("droid")) {
    emoji = "🤖";
  } else if (lowerPrompt.includes("cloud") || lowerPrompt.includes("sky") || lowerPrompt.includes("wind") || lowerPrompt.includes("storm")) {
    emoji = "☁️";
  } else if (lowerPrompt.includes("pirate") || lowerPrompt.includes("ship") || lowerPrompt.includes("boat") || lowerPrompt.includes("island")) {
    emoji = "🏴‍☠️";
  } else if (lowerPrompt.includes("lion") || lowerPrompt.includes("safari") || lowerPrompt.includes("jungle lion")) {
    emoji = "🦁";
  } else if (lowerPrompt.includes("rabbit") || lowerPrompt.includes("bunny") || lowerPrompt.includes("hare")) {
    emoji = "🐰";
  } else if (lowerPrompt.includes("ghost") || lowerPrompt.includes("spooky") || lowerPrompt.includes("haunted")) {
    emoji = "👻";
  } else if (lowerPrompt.includes("owl") || lowerPrompt.includes("nest") || lowerPrompt.includes("bird")) {
    emoji = "🦉";
  } else if (lowerPrompt.includes("frog") || lowerPrompt.includes("toad") || lowerPrompt.includes("pond")) {
    emoji = "🐸";
  } else if (lowerPrompt.includes("alien") || lowerPrompt.includes("ufo") || lowerPrompt.includes("saucer")) {
    emoji = "👽";
  }

  // Create a beautiful custom SVG vector illustration with rich gradients, a neon borders frame, and shooting stars
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%">
    <defs>
      <!-- Deep space core radial field -->
      <radialGradient id="bgGrad" cx="50%" cy="50%" r="75%">
        <stop offset="0%" stop-color="#1e184a" />
        <stop offset="60%" stop-color="#0f0b2a" />
        <stop offset="100%" stop-color="#050314" />
      </radialGradient>
      
      <!-- Majestic golden picture frame gradient -->
      <linearGradient id="frameGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#ffe293" />
        <stop offset="25%" stop-color="#e2b83b" />
        <stop offset="50%" stop-color="#9a6e0c" />
        <stop offset="75%" stop-color="#e2b83b" />
        <stop offset="100%" stop-color="#ffedd3" />
      </linearGradient>

      <!-- Whimsical pink/indigo ambient neon highlight -->
      <linearGradient id="glowGrad" x1="0%" y1="0%" x2="0%" y2="100%">
        <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.95" />
        <stop offset="100%" stop-color="#6366f1" stop-opacity="0.95" />
      </linearGradient>

      <!-- Gaussian glow -->
      <filter id="neonGlow" x="-20%" y="-20%" width="140%" height="140%">
        <feGaussianBlur stdDeviation="8" result="blur" />
        <feComposite in="SourceGraphic" in2="blur" operator="over" />
      </filter>
    </defs>

    <!-- Base Canvas sheet -->
    <rect width="512" height="512" rx="40" fill="url(#bgGrad)" />

    <!-- Radiant Ambient Neon Outer Halo -->
    <rect x="25" y="25" width="462" height="462" rx="32" fill="none" stroke="url(#glowGrad)" stroke-width="2.5" filter="url(#neonGlow)" />
    
    <!-- Fine inner beaded royal gold frame border -->
    <rect x="35" y="35" width="442" height="442" rx="26" fill="none" stroke="url(#frameGrad)" stroke-width="4.5" stroke-dasharray="10 3" />
    
    <!-- Elaborate Corner Ornamental Accents -->
    <circle cx="35" cy="35" r="8" fill="url(#frameGrad)" />
    <polygon points="35,26 37,33 44,35 37,37 35,44 33,37 26,35 33,33" fill="#ffffff" />
    
    <circle cx="477" cy="35" r="8" fill="url(#frameGrad)" />
    <polygon points="477,26 479,33 486,35 479,37 477,44 475,37 468,35 475,33" fill="#ffffff" />
    
    <circle cx="35" cy="477" r="8" fill="url(#frameGrad)" />
    <polygon points="35,468 37,475 44,477 37,479 35,486 33,479 26,477 33,475" fill="#ffffff" />
    
    <circle cx="477" cy="477" r="8" fill="url(#frameGrad)" />
    <polygon points="477,468 479,475 486,477 479,479 477,486 475,479 468,477 475,475" fill="#ffffff" />

    <!-- Whimsical shooting stars and glitter bursts -->
    <g opacity="0.6">
      <polygon points="110,85 113,91 119,93 113,95 110,101 107,95 101,93 107,91" fill="#fff9d8" />
      <polygon points="410,110 412,115 417,117 412,119 410,124 408,119 403,117 408,115" fill="#fff9d8" />
      <polygon points="90,390 92,395 97,397 92,399 90,404 88,399 83,397 88,395" fill="#fff9d8" />
      <polygon points="420,400 422,405 427,407 422,409 420,414 418,409 413,407 418,405" fill="#fff9d8" />
      
      <!-- Whimsical rings and dots -->
      <circle cx="75" cy="220" r="4" fill="#818cf8" />
      <circle cx="440" cy="240" r="5" fill="#f43f5e" />
      <circle cx="140" cy="430" r="3" fill="#38bdf8" />
      <circle cx="330" cy="80" r="4.5" fill="#fbbf24" />
    </g>

    <!-- Centerpiece Glowing Moonlit Core Highlight -->
    <circle cx="256" cy="230" r="115" fill="url(#glowGrad)" opacity="0.18" filter="url(#neonGlow)" />
    
    <!-- Intricate clock-ring celestial borders -->
    <circle cx="256" cy="230" r="95" fill="none" stroke="url(#frameGrad)" stroke-width="1.2" stroke-dasharray="14 4" opacity="0.75" />
    <circle cx="256" cy="230" r="105" fill="none" stroke="url(#glowGrad)" stroke-width="1.5" opacity="0.45" />

    <!-- Central Magical Character Emoji -->
    <text x="257" y="272" font-family="'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif" font-size="122" text-anchor="middle" filter="drop-shadow(0px 8px 16px rgba(0,0,0,0.65))">
      ${emoji}
    </text>

    <!-- Ambient swirling fairy winds -->
    <path d="M 125 290 Q 256 165 385 295 Q 256 425 125 290" fill="none" stroke="url(#frameGrad)" stroke-width="1.8" stroke-dasharray="8 6" opacity="0.3" />

    <!-- Playful Royal Plaque Name Ribbon -->
    <g transform="translate(0, 395)">
      <!-- Base Layer Drop-Shadow -->
      <path d="M 80 15 L 110 0 L 402 0 L 432 15 L 420 38 L 92 38 Z" fill="#04020a" opacity="0.8" />
      
      <!-- Actual plaque card -->
      <path d="M 90 10 Q 256 0 422 10 L 410 38 Q 256 28 102 38 Z" fill="#1b123d" stroke="url(#frameGrad)" stroke-width="1.5" />
      
      <!-- Flanking stars -->
      <polygon points="125,20 127,24 131,25 127,26 125,30 123,26 119,25 123,24" fill="url(#frameGrad)" />
      <polygon points="387,20 389,24 393,25 389,26 387,30 385,26 381,25 385,24" fill="url(#frameGrad)" />

      <!-- Banner Header Title -->
      <text x="256" y="27" font-family="'Inter', system-ui, -apple-system, sans-serif" font-size="11.5" font-weight="900" fill="#ffeaa8" letter-spacing="2.8" text-anchor="middle" opacity="0.95">
        FAIRYTALE CANVAS
      </text>
    </g>

    <!-- Footnote watermarks -->
    <text x="256" y="475" font-family="monospace, 'JetBrains Mono', Courier" font-size="8.5" font-weight="700" fill="#a5b4fc" opacity="0.4" letter-spacing="1.2" text-anchor="middle">
      FAIRY ARTIST • CREATIVE STANDBY MODEL ACTIVE
    </text>
  </svg>`;

  const base64 = Buffer.from(svg).toString("base64");
  return `data:image/svg+xml;base64,${base64}`;
}

/**
 * 2. IMAGE ILLUSTRATION ENDPOINT
 * Generates high-quality drawings with custom resolution.
 * If API limits or quota exhaustions are met on high-pro models, falls back safely to flash-image,
 * and finally to majestic custom-built dynamic vector SVG illustration boards.
 */
app.post("/api/generate-image", async (req, res) => {
  const { prompt, imageSize } = req.body;

  try {
    if (!prompt) {
      return res.status(400).json({ error: true, message: "Prompt is required" });
    }

    const size = imageSize || "1K";
    let base64Image = "";
    
    // Model cascading order of preference:
    // 1st: gemini-3-pro-image-preview
    // 2nd: gemini-3.1-flash-image (High Quality)
    // 3rd: gemini-2.5-flash-image (Fast General)
    const modelsToTry = [
      "gemini-3-pro-image-preview",
      "gemini-3.1-flash-image",
      "gemini-2.5-flash-image"
    ];

    let lastError: any = null;

    for (const model of modelsToTry) {
      try {
        console.log(`Trying image model: ${model}...`);
        const response = await ai.models.generateContent({
          model: model,
          contents: {
            parts: [{ text: prompt }]
          },
          config: {
            imageConfig: {
              aspectRatio: "1:1",
              imageSize: size
            }
          }
        });

        const candidates = response.candidates;
        if (candidates && candidates[0]?.content?.parts) {
          for (const part of candidates[0].content.parts) {
            if (part.inlineData) {
              base64Image = part.inlineData.data;
              break;
            }
          }
        }

        if (base64Image) {
          console.log(`Success generating image with ${model}!`);
          break;
        }
      } catch (err: any) {
        console.error(`Model ${model} failed to generate image:`, err.message || err);
        lastError = err;
      }
    }

    // If fully depleted/fails, do not crash or throw an error. Produce a magnificent themed vector SVG!
    if (!base64Image) {
      console.warn("All image models failed or hit quota limits. Fabricating a whimsical fairytale vector SVG board instead!");
      const fallbackUrl = generateFallbackSVG(prompt);
      return res.json({ imageUrl: fallbackUrl, isPlaceholder: true });
    }

    res.json({ imageUrl: `data:image/png;base64,${base64Image}` });
  } catch (error: any) {
    // Ultimate failsafe
    console.warn("Failsafe triggers in image generator:", error.message || error);
    const ultimateFallback = generateFallbackSVG(prompt || "Magic Storybook");
    res.json({ imageUrl: ultimateFallback });
  }
});

/**
 * Helper to prepend a 44-byte WAV header to 24000Hz, 16-bit, Mono PCM audio
 */
function pcmToWav(pcmBuffer: Buffer, sampleRate: number = 24000): Buffer {
  const header = Buffer.alloc(44);
  const dataLength = pcmBuffer.length;
  const fileLength = dataLength + 36;
  
  header.write("RIFF", 0);
  header.writeUInt32LE(fileLength, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16); // Subchunk1Size (16 for PCM)
  header.writeUInt16LE(1, 20); // AudioFormat (1 for PCM)
  header.writeUInt16LE(1, 22); // NumChannels (1 for Mono)
  header.writeUInt32LE(sampleRate, 24); // SampleRate (24000)
  header.writeUInt32LE(sampleRate * 2, 28); // ByteRate (SampleRate * NumChannels * BitsPerSample/8 = 24000 * 1 * 2 = 48000)
  header.writeUInt16LE(2, 32); // BlockAlign (NumChannels * BitsPerSample/8 = 1 * 2 = 2)
  header.writeUInt16LE(16, 34); // BitsPerSample (16 bits)
  header.write("data", 36);
  header.writeUInt32LE(dataLength, 40);
  
  return Buffer.concat([header, pcmBuffer]);
}

/**
 * 3. TEXT-TO-SPEECH ENDPOINT
 * Converts book page texts into high-quality children narrator voice audio (gemini-3.1-flash-tts-preview)
 */
app.post("/api/text-to-speech", async (req, res) => {
  const { text, voiceName } = req.body;

  try {
    if (!text) {
      return res.status(400).json({ error: true, message: "Text is required to convert to speech" });
    }

    // Supported voices: Puck, Charon, Kore, Fenrir, Zephyr
    const selectedVoice = voiceName || "Kore";

    const response = await generateContentWithRetry({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: selectedVoice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

    if (!base64Audio) {
      throw new Error("No speech audio returned from voice model");
    }

    // Convert raw PCM buffer (24000Hz, 16-bit, Mono) to web-playable WAV
    const pcmBuffer = Buffer.from(base64Audio, 'base64');
    const wavBuffer = pcmToWav(pcmBuffer, 24000);
    const base64Wav = wavBuffer.toString('base64');

    res.json({ audioBase64: base64Wav });
  } catch (error: any) {
    handleError(res, error, "Failed to convert story text to speech");
  }
});

/**
 * 4. MULTI-TURN CHAT ENDPOINT
 * Maintains story interaction chatbot utilizing simple HTTP history passing
 */
app.post("/api/chat", async (req, res) => {
  const { history, message, systemInstruction } = req.body;

  try {
    // Format conversation history to match Gemini requirements:
    // Alternating between 'user' and 'model' roles
    const contentsPayload = [];

    if (history && Array.isArray(history)) {
      for (const msg of history) {
        contentsPayload.push({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.text }]
        });
      }
    }

    // Append the current message
    contentsPayload.push({
      role: 'user',
      parts: [{ text: message }]
    });

    const response = await generateContentWithRetry({
      model: "gemini-3.5-flash",
      contents: contentsPayload,
      config: {
        systemInstruction: systemInstruction || "You are a friendly story helper.",
        temperature: 0.8
      }
    });

    const replyText = response.text;
    if (!replyText) {
      throw new Error("No response generated from chatbot");
    }

    res.json({ text: replyText });
  } catch (error: any) {
    handleError(res, error, "Story Buddy failed to reply");
  }
});


// Start custom Vite server depending on environment
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in DEVELOPMENT mode with Vite Middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in PRODUCTION mode...");
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
