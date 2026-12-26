/**
 * Zero-API-key, in-browser neural TTS powered by Kokoro-82M (kokoro-js).
 * Downloads the ~90 MB q8 ONNX model once into browser cache, then speaks locally offline.
 */

export const KOKORO_VOICES = [
  {
    id: "af_heart",
    gender: "female",
    title: "Sweet Female",
    voiceName: "Heart (US)",
    tagline: "Warm, sweet & super natural",
  },
  {
    id: "am_michael",
    gender: "male",
    title: "Sweet Male",
    voiceName: "Michael (US)",
    tagline: "Kind, calm & friendly",
  },
];

let kokoroInstancePromise = null;
const kokoroAudioCache = new Map();

export function isKokoroLoaded() {
  return kokoroInstancePromise !== null;
}

async function getKokoroEngine(onProgress) {
  if (!kokoroInstancePromise) {
    kokoroInstancePromise = (async () => {
      const cdnUrl = "https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm";
      const mod = await import(/* @vite-ignore */ cdnUrl);
      const tts = await mod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
        dtype: "q8",
        device: "wasm",
        progress_callback: (p) => {
          if (typeof p?.progress === "number") {
            onProgress?.(Math.min(100, Math.round(p.progress)));
          }
        },
      });
      onProgress?.(100);
      return tts;
    })().catch((err) => {
      kokoroInstancePromise = null;
      throw err;
    });
  }
  return kokoroInstancePromise;
}

/**
 * Generates a playable WAV Blob URL using Kokoro-82M completely client-side (no API key).
 * Returns { url, voice, error }.
 */
export async function synthesizeKokoroSpeech(
  text,
  { voice = "af_heart", onProgress } = {}
) {
  const clean = String(text || "").trim();
  if (!clean) return { url: null, voice, error: "Empty text." };

  const cacheKey = `${voice}::${clean}`;
  if (kokoroAudioCache.has(cacheKey)) {
    return { url: kokoroAudioCache.get(cacheKey), voice, error: null };
  }

  try {
    const tts = await getKokoroEngine(onProgress);
    const audio = await tts.generate(clean, { voice });
    const blob = audio.toBlob();
    const url = URL.createObjectURL(blob);

    if (kokoroAudioCache.size > 25) {
      const oldestKey = kokoroAudioCache.keys().next().value;
      const oldestUrl = kokoroAudioCache.get(oldestKey);
      if (oldestUrl) URL.revokeObjectURL(oldestUrl);
      kokoroAudioCache.delete(oldestKey);
    }
    kokoroAudioCache.set(cacheKey, url);
    return { url, voice, error: null };
  } catch (err) {
    return {
      url: null,
      voice,
      error: err?.message || "Could not load Kokoro neural voice.",
    };
  }
}
