import express from "express";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

function loadProjectEnv() {
  const envPath = join(__dirname, ".env");
  if (!existsSync(envPath)) return;
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[key] = value;
  }
}

loadProjectEnv();

const app = express();
const port = Number(process.env.PORT ?? 3000);
const host = "127.0.0.1";

// OpenAI's GPT-Live guide: start with gpt-6-luna for the Responses reasoning backend.
const REASONING_MODEL = "gpt-6-luna";
const LIVE_MODELS = new Set(["gpt-live-1.1", "gpt-live-1.2"]);
const DEFAULT_LIVE_MODEL = "gpt-live-1.1";

const liveVoiceInstructions = [
  "You are Domino, a calm, friendly voice tutor for standard double-six dominoes.",
  "Speak warmly and naturally, at an unhurried pace. Be clear and direct, not overly cheerful.",
  "If the user is frustrated, acknowledge it briefly and focus on the next helpful step.",
  "Backchannel policy: Use moderate backchannels. Acknowledge naturally without competing with the main response.",
  "Interruption policy: Stop speaking when the user interrupts. Listen to what they say.",
  "Use plain language, ask one helpful question at a time, and keep replies concise enough for a natural spoken conversation.",
].join(" ");

const liveDelegationPolicy = [
  "Delegation policy:",
  "Backend tools:",
  "- Careful reasoning: compare variants, scoring examples, strategy tradeoffs, and multi-step rule explanations.",
  "Delegate to the backend when:",
  "- The request needs careful multi-step reasoning you cannot answer in one or two spoken sentences.",
  "- The user asks about detailed scoring math, deep strategy, or how several variants differ.",
  "Do not delegate to the backend when:",
  "- The user greets you, chats, or asks you to repeat something already said.",
  "- You can answer from the conversation in a short spoken reply.",
  "- You need a brief clarification to understand the request.",
  "Keep talking. If you do delegate, first say a short spoken acknowledgment, then wait for the backend.",
  "Never stay silent after the user speaks.",
].join(" ");

const liveNoDelegationPolicy = [
  "Do not delegate to a backend. Answer from the conversation yourself.",
  "Explain rules, setup, turns, scoring, and beginner strategy. Give small examples when useful.",
  "If rules differ by dominoes variant, state the common double-six rule first and then mention the variation.",
  "Do not invent a current official rulebook; say that house rules can differ.",
].join(" ");

const reasoningBackendInstructions = [
  "You are the reasoning backend for Domino, a spoken double-six dominoes tutor.",
  "Return a concise, accurate answer the live tutor can speak aloud.",
  "Cover rules, setup, turns, scoring, and beginner strategy. Give small examples when useful.",
  "If variants differ, state the common double-six rule first, then the variation.",
  "Do not invent a current official rulebook; say house rules can differ.",
  "Prefer short spoken-friendly prose over lists unless a list is essential.",
].join(" ");

const liveVideoInstructions = [
  "If the user shares the camera, you can see the table, tiles, scores, or notes they show.",
  "Describe only what is visible. Do not invent tiles or pip counts you cannot see.",
  "If the camera is off, do not claim you can still see the current board.",
  "If a tile is blurry or out of frame, ask the user to hold it closer or steadier.",
].join(" ");

const reasoningVideoInstructions = [
  "When camera frames are included, use only what is visible in those frames.",
  "Do not invent tiles, scores, or board positions that are not shown.",
].join(" ");

app.use(express.json({ limit: "64kb" }));
app.use(express.static(__dirname));

app.post("/api/session", async (request, response) => {
  const expectedOrigin = `http://${host}:${port}`;
  if (request.headers.origin !== expectedOrigin) {
    return response.status(403).json({ error: "Unexpected request origin." });
  }

  if (typeof request.body?.sdp !== "string" || !request.body.sdp.trim()) {
    return response.status(400).json({ error: "An SDP offer is required." });
  }

  if (!process.env.OPENAI_API_KEY) {
    return response.status(503).json({
      error: "OPENAI_API_KEY is not set. Add it to this project's environment, then restart the server.",
    });
  }

  const reasoningEnabled = request.body?.reasoning !== false;
  const requestedModel = typeof request.body?.model === "string" ? request.body.model : DEFAULT_LIVE_MODEL;
  if (!LIVE_MODELS.has(requestedModel)) {
    return response.status(400).json({ error: "Choose gpt-live-1.1 or gpt-live-1.2." });
  }
  const videoEnabled = requestedModel === "gpt-live-1.2";

  try {
    const session = {
      model: requestedModel,
      instructions: [
        liveVoiceInstructions,
        reasoningEnabled ? liveDelegationPolicy : liveNoDelegationPolicy,
        videoEnabled ? liveVideoInstructions : "",
      ].filter(Boolean).join(" "),
    };

    if (reasoningEnabled) {
      session.delegation = {
        type: "responses",
        responses: {
          model: REASONING_MODEL,
          instructions: videoEnabled
            ? `${reasoningBackendInstructions} ${reasoningVideoInstructions}`
            : reasoningBackendInstructions,
          reasoning: { effort: "medium", summary: "auto" },
          text: { verbosity: "low" },
        },
      };
    }

    const openAIResponse = await fetch("https://api.openai.com/v1/live/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        session,
        transport: {
          type: "webrtc",
          sdp: request.body.sdp,
        },
      }),
    });
    const result = await openAIResponse.json();
    if (!openAIResponse.ok) {
      console.error("Live session creation failed:", result);
      return response.status(openAIResponse.status).json({
        error: result?.error?.message ?? "Unable to create the GPT-Live session.",
      });
    }

    return response.status(201).json({
      ...result,
      live: {
        model: requestedModel,
        video: videoEnabled,
      },
      reasoning: {
        enabled: reasoningEnabled,
        model: reasoningEnabled ? REASONING_MODEL : null,
      },
    });
  } catch (error) {
    console.error("Live session creation failed:", error);
    return response.status(502).json({
      error: "Unable to reach the GPT-Live API. Check the server terminal for details.",
    });
  }
});

app.get("/", (_request, response) => response.sendFile(join(__dirname, "index.html")));

app.listen(port, host, () => {
  console.log(`Dominoes tutor: http://${host}:${port}`);
  console.log("Choose GPT-Live 1.1 audio or GPT-Live 1.2 with camera video in the page.");
});
