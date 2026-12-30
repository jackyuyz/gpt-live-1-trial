// Shared by the page and server.mjs, so the choices shown always match the choices accepted.
// Voices: https://developers.openai.com/api/docs/guides/live-conversations#voice-options

const voice = (value, label, language, detail) => ({ value, label: `${label} · ${detail}`, group: language });

export const VOICE_SETTINGS = {
  voice: {
    label: "Voice",
    hint: "Each voice is made for the language it is listed under. It can speak others, but the accent may carry over.",
    default: "marin",
    options: [
      voice("marin", "Marin", "Default", "OpenAI default"),
      voice("gleam", "Gleam", "English", "North American, feminine"),
      voice("meridian", "Meridian", "English", "North American, masculine"),
      voice("delta", "Delta", "English", "Southern U.S., feminine"),
      voice("cinder", "Cinder", "English", "Southern U.S., masculine"),
      voice("halo", "Halo", "English", "British, feminine"),
      voice("vesper", "Vesper", "English", "British, masculine"),
      voice("willow", "Willow", "English", "Irish, feminine"),
      voice("stone", "Stone", "English", "Irish, masculine"),
      voice("pearl", "Pearl", "English", "Australian, feminine"),
      voice("quartz", "Quartz", "English", "Australian, feminine"),
      voice("ripple", "Ripple", "English", "Australian, masculine"),
      voice("aabha", "Aabha", "English", "Indian, feminine"),
      voice("beacon", "Beacon", "English", "Filipino, masculine"),
      voice("bailin", "Bailin", "Mandarin Chinese", "feminine"),
      voice("tanyang", "Tanyang", "Mandarin Chinese", "masculine"),
      voice("yomna", "Yomna", "Arabic", "Egyptian, feminine"),
      voice("nader", "Nader", "Arabic", "Egyptian, masculine"),
      voice("brise", "Brise", "French", "feminine"),
      voice("sillage", "Sillage", "French", "masculine"),
      voice("nuri", "Nuri", "German", "feminine"),
      voice("juni", "Juni", "German", "feminine"),
      voice("flitz", "Flitz", "German", "masculine"),
      voice("nira", "Nira", "Hindi", "feminine"),
      voice("harema", "Harema", "Japanese", "feminine"),
      voice("shida", "Shida", "Japanese", "masculine"),
      voice("noeul", "Noeul", "Korean", "feminine"),
      voice("sandeul", "Sandeul", "Korean", "masculine"),
      voice("bossa", "Bossa", "Portuguese", "Brazilian, feminine"),
      voice("tempo", "Tempo", "Portuguese", "Brazilian, masculine"),
      voice("calandria", "Calandria", "Spanish", "Argentine, feminine"),
      voice("compas", "Compás", "Spanish", "Argentine, masculine"),
      voice("hornero", "Hornero", "Spanish", "Argentine, masculine"),
      voice("luciernaga", "Luciérnaga", "Spanish", "Mexican, feminine"),
      voice("destello", "Destello", "Spanish", "Mexican, masculine"),
      voice("senda", "Senda", "Spanish", "Spain, feminine"),
      voice("lino", "Lino", "Spanish", "Spain, masculine"),
      voice("yaz", "Yaz", "Turkish", "feminine"),
      voice("orkun", "Orkun", "Turkish", "masculine"),
    ],
  },
  eagerness: {
    label: "Reply timing",
    hint: "How soon the tutor answers when you pause. Choose Patient if it cuts in while you are thinking.",
    default: "medium",
    options: [
      { value: "low", label: "Patient" },
      { value: "medium", label: "Balanced" },
      { value: "high", label: "Quick" },
    ],
  },
  tone: {
    label: "Tone",
    default: "warm",
    options: [
      { value: "warm", label: "Warm", prompt: "Be calm and friendly. Speak warmly and naturally. Be clear and direct, not overly cheerful." },
      { value: "casual", label: "Casual", prompt: "Use a casual register: contractions, familiar words, and natural everyday phrases, as in a relaxed conversation." },
      { value: "formal", label: "Formal", prompt: "Use a formal register: complete sentences and precise vocabulary, with no contractions or slang. Stay polite and explicit." },
      { value: "energetic", label: "Energetic", prompt: "Sound lively and encouraging, with animated delivery. Show enthusiasm for progress without exaggerating." },
    ],
  },
  pace: {
    label: "Speaking pace",
    default: "natural",
    options: [
      { value: "slow", label: "Slow", prompt: "Speak slowly and deliberately, with steady, unhurried articulation. Do not slow down by adding long silences." },
      { value: "natural", label: "Natural", prompt: "Speak at an unhurried, natural pace." },
      { value: "fast", label: "Fast", prompt: "Speak at a brisk, fluent pace with minimal pauses. Keep every word clear." },
    ],
  },
  length: {
    label: "Answer length",
    default: "balanced",
    options: [
      { value: "short", label: "Short", prompt: "Answer routine questions in one or two short sentences." },
      { value: "balanced", label: "Balanced", prompt: "Keep replies concise enough for a natural spoken conversation." },
      { value: "detailed", label: "Detailed", prompt: "Explain fully, with reasons and an example where it helps. Break long answers into small steps." },
    ],
  },
  language: {
    label: "Spoken language",
    default: "auto",
    options: [
      { value: "auto", label: "Match what I speak", prompt: "" },
      ...["English", "Mandarin Chinese", "Arabic", "French", "German", "Hindi", "Japanese", "Korean", "Portuguese", "Spanish", "Turkish"]
        .map((name) => ({ value: name, label: name, prompt: `Speak ${name} unless the user asks to switch.` })),
    ],
  },
};

const findOption = (name, value) => VOICE_SETTINGS[name].options.find((option) => option.value === value);

export function defaultVoiceSettings() {
  return Object.fromEntries(Object.entries(VOICE_SETTINGS).map(([name, setting]) => [name, setting.default]));
}

// Fills in missing settings and lists any that are not supported.
export function readVoiceSettings(input) {
  const settings = defaultVoiceSettings();
  const invalid = [];
  for (const name of Object.keys(settings)) {
    const value = input?.[name];
    if (value === undefined) continue;
    if (findOption(name, value)) settings[name] = value;
    else invalid.push(name);
  }
  return { settings, invalid };
}

export function speakingStylePrompt(settings) {
  return ["tone", "pace", "length", "language"]
    .map((name) => findOption(name, settings[name]).prompt)
    .filter(Boolean)
    .join(" ");
}
