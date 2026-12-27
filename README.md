# GPT-Live trial — Dominoes Tutor

A small local experiment for OpenAI’s GPT-Live voice models. It opens a full-duplex WebRTC session with a spoken dominoes tutor, and can attach a separate **reasoning backend** for harder questions.

Choose **GPT-Live 1.1** (`gpt-live-1.1`) for the audio lesson, or **GPT-Live 1.2** (`gpt-live-1.2`) for a session that can also take live camera video. The page shows the matching panel for the selected model.

The OpenAI API key is used only by `server.mjs`. Voice and reasoning share that same key. It is never sent to the browser.

## Architecture

Official GPT-Live docs split the product in two:

1. **GPT-Live** handles the spoken conversation. It listens, speaks, and decides when to ask a backend for help.
2. **Responses delegation** is the reasoning layer. GPT-Live calls a Responses model, supplies conversation context, and speaks the result.

This trial follows that recommended path:

- Voice models: `gpt-live-1.1` by default, or `gpt-live-1.2` when that model is selected
- Reasoning backend: **GPT-6 Luna** (`gpt-6-luna`), OpenAI’s current suggested starting backend for Live (`gpt-6-sol` for harder tasks)
- Mode: `delegation.type: "responses"` when the toggle is on

References:

- [Getting started with GPT-Live](https://developers.openai.com/api/docs/guides/live)
- [WebRTC and live video](https://developers.openai.com/api/docs/guides/voice-webrtc)
- [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation)
- [Prompting GPT-Live](https://developers.openai.com/api/docs/guides/live-prompting)

## Model selection

Choose the model **before** you start a lesson. Live cannot change model mid-session.

| Selection | What happens |
| --- | --- |
| **GPT-Live 1.1** | Audio lesson on `gpt-live-1.1`. The page shows the 1.1 audio panel. Same voice flow as the original trial: microphone, captions, optional reasoning. |
| **GPT-Live 1.2** | Session on `gpt-live-1.2`. The page shows the camera panel. The browser negotiates a send-only video track with the offer. Camera permission is requested only after you select **Share camera**. You can stop sharing and keep talking. |

## Reasoning toggle

The **Reasoning layer** switch is **on by default**.

| Toggle | What happens |
| --- | --- |
| **On** | Session is created with Responses delegation to GPT-6 Luna (`reasoning.effort: medium`, `summary: auto`). Harder questions can be handed off. Reasoning summaries appear in the transcript. Backend tokens are billed extra. |
| **Off** | Voice chat only. No Responses backend. The live prompt tells the tutor not to delegate. |

Live cannot change delegation mode after `session.started`. Turn the switch **before** you start a lesson. During a call the toggle is locked; end the lesson to change it.

## What this trial covers

| Capability | In this trial? |
| --- | --- |
| Live voice conversation | Yes, on 1.1 or 1.2 |
| GPT-Live 1.2 camera video | Yes, when GPT-Live 1.2 is selected |
| Typed questions + live captions | Yes, as Live context injects — not Realtime chat turns |
| Session cost / duration meter | Yes |
| Reasoning / thinking summaries | Yes, when the toggle is on |
| Delegation to GPT-6 Luna | Yes, when the toggle is on |
| Tools / function calling / web search | No |

## Billing

Two separate bills, one API key:

- **Voice (`gpt-live-1.1` or `gpt-live-1.2`)**: **$0.05 per minute**, billed per second. Idle time in an open session still counts.
- **Video (`gpt-live-1.2`)**: an extra **$0.02 per minute** only while the camera is sharing, for **$0.07 per minute** total during that time.
- **Reasoning (`gpt-6-luna`)**: token usage from delegated Responses calls, billed at that model’s current Responses rates. The on-page dollar figure is a rough estimate.

The usage panel adds those together. Duration comes from official Live snapshots (`session.usage.updated`, then `session.closed`). Those snapshots are cumulative; they are not amounts to add together. Video time in the estimate is measured locally while the camera track is live.

Creating a WebRTC session bills about 15 seconds of voice time during initialization. OpenAI credits that against the running session, so do not add another 15 seconds on top of the reported duration.

## Usage meter

- **Estimated USD** = voice time + camera time on 1.2 + delegated Luna tokens (if any)
- **Billed time** from Live usage events
- **Context** occupancy from `context_window.usage_ratio`
- **Backend tokens** from nested `response.completed` events
- **Reasoning** captions from `session.delegation.created` and `response.reasoning_summary_text.delta`

End the lesson with **End lesson** so the client can receive `session.closed` and freeze the final billed seconds.

## How it works

1. The browser builds a WebRTC peer connection and an `oai-events` data channel. A 1.2 session also adds a send-only video transceiver before the offer.
2. `POST /api/session` sends the SDP offer plus `{ reasoning: true|false, model: "gpt-live-1.1"|"gpt-live-1.2" }`.
3. The server posts to `https://api.openai.com/v1/live/sessions` with the selected Live model and, if reasoning is on, `delegation.responses.model: "gpt-6-luna"`.
4. The browser applies the SDP answer and waits for `session.started`.
5. Audio, captions, usage, and nested Responses events arrive over the data channel. In a 1.2 lesson, **Share camera** attaches a video track with `replaceTrack()`.

The page also lets you type a question during a live session. GPT-Live does **not** accept Realtime’s `conversation.item.create`. Typed text is injected with `session.thinking.append` and `session.commentary.append` so the tutor can answer aloud. A voice-only app does not need this path.

Main files:

- `server.mjs` — local server, Live session creation, model selection, optional Responses delegation
- `index.html` — voice UI, 1.1 / 1.2 model selection, camera sharing, reasoning toggle, captions, usage meter

## Run it

You need an OpenAI API project with access to `gpt-live-1.1`, `gpt-live-1.2`, and `gpt-6-luna`. Camera sharing also needs a browser camera.

1. Copy `.env.example` to `.env` and put your project API key in `OPENAI_API_KEY`. The server loads this file on startup. Uncommented values in `.env` override the same variable from your shell (for example `~/.zshrc`). Commented or missing keys still fall back to the shell.
2. Install packages:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://127.0.0.1:3000](http://127.0.0.1:3000). Reasoning is on by default. Select **GPT-Live 1.1** for an audio lesson, or **GPT-Live 1.2** to show the camera panel. Select **Start voice lesson** and allow microphone access. In a 1.2 lesson, select **Share camera** when you want the tutor to see.

Use `npm run dev` if you want the server to restart when `server.mjs` changes.
