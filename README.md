# GPT-Live trial — Dominoes and General Tutor

A small local experiment for OpenAI’s GPT-Live voice models. It opens a full-duplex WebRTC session with a spoken tutor, and can attach a separate **reasoning backend** for harder questions.

The page starts in **Dominoes** mode. Use the segmented control at the top to switch to **General** mode for code, documents, diagrams, and other learning topics. Both modes have the same features: Live model choice, reasoning, captions, typed questions, usage, Price, and on GPT-Live 1.2 camera or screen sharing. The difference is the prompt and the color theme. Dominoes stays green; General is blue.

Choose **GPT-Live 1.1** (`gpt-live-1.1`) for the audio lesson, or **GPT-Live 1.2** (`gpt-live-1.2`) for a session that can also take live camera or screen video. The page shows the matching panel for the selected model.

The OpenAI API key is used only by `server.mjs`. Voice and reasoning share that same key. It is never sent to the browser.

## Architecture

Official GPT-Live docs split the product in two:

1. **GPT-Live** handles the spoken conversation. It listens, speaks, and decides when to ask a backend for help.
2. **Responses delegation** is the reasoning layer. GPT-Live calls a Responses model, supplies conversation context, and speaks the result.

This trial follows that recommended path:

- Voice models: `gpt-live-1.1` by default, or `gpt-live-1.2` when that model is selected
- Reasoning backend: **GPT-6 Luna** (`gpt-6-luna`) by default, OpenAI’s current suggested starting backend for Live. You can also choose other reasoning models such as `gpt-6-sol`, `gpt-6.2-sol`, or `gpt-6.3-astra`.
- Mode: `delegation.type: "responses"` when the toggle is on

References:

- [Getting started with GPT-Live](https://developers.openai.com/api/docs/guides/live)
- [WebRTC and live video](https://developers.openai.com/api/docs/guides/voice-webrtc)
- [Delegation and tools](https://developers.openai.com/api/docs/guides/live-delegation)
- [Prompting GPT-Live](https://developers.openai.com/api/docs/guides/live-prompting)

## Tutor mode

Choose **Dominoes** or **General** **before** you start a lesson. Live cannot change the session prompt after it is created.

| Selection | What happens |
| --- | --- |
| **Dominoes** (default) | Green theme. Page title is Dominoes Tutor. Session instructions are for a spoken double-six dominoes coach. |
| **General** | Blue theme. Page title is General Tutor. Session instructions are for a general spoken tutor covering code, documents, and other topics. |

Both modes can use GPT-Live 1.1 or 1.2, the reasoning toggle, any selectable reasoning model, captions, typed questions, the usage meter, and Price. On GPT-Live 1.2, both modes can share the camera or a screen.

## Model selection

Choose the model **before** you start a lesson. Live cannot change model mid-session.

| Selection | What happens |
| --- | --- |
| **GPT-Live 1.1** | Audio lesson on `gpt-live-1.1`. The page shows the 1.1 audio panel. Same voice flow as the original trial: microphone, captions, optional reasoning. |
| **GPT-Live 1.2** | Session on `gpt-live-1.2`. The page shows the video panel. The browser negotiates a send-only video track with the offer. After the lesson starts, choose **Share camera** or **Share screen**. Only one source is sent at a time. You can switch between them during the lesson without reconnecting. Chrome and Safari show their own picker so you can share a whole screen or a single window. On macOS, allow Screen Recording for the browser if asked. |

## Voice settings

**Settings**, at the top right, opens one set of voice settings shared by Dominoes and General. They are saved in the browser. The Live API fixes them when a session starts, so a change made during a lesson applies to the next one.

| Setting | How it is applied |
| --- | --- |
| **Voice** | `audio.output.voice`. Default `marin`, plus the 38 voices in OpenAI's [voice table](https://developers.openai.com/api/docs/guides/live-conversations#voice-options). |
| **Reply timing** | `speech_eagerness`: `low`, `medium` (default), or `high`. |
| **Tone**, **Speaking pace**, **Answer length**, **Spoken language** | Added to `instructions`. The Live API has no separate fields for these, so results can vary. |

## Reasoning toggle and model

The **Reasoning layer** switch is **on by default**. The **Reasoning model** selector defaults to `gpt-6-luna`, the model OpenAI currently recommends for GPT-Live. Choose another reasoning model before you start if you want a stronger or more expensive backend.

| Toggle | What happens |
| --- | --- |
| **On** | Session is created with Responses delegation to the selected reasoning model (`reasoning.effort: medium`, `summary: auto`). Harder questions can be handed off. Reasoning summaries appear in the transcript. Backend tokens are billed extra. |
| **Off** | Voice chat only. No Responses backend. The live prompt tells the tutor not to delegate. The reasoning-model selector is disabled. |

Live cannot change delegation mode after `session.started`. Turn the switch and choose the reasoning model **before** you start a lesson. During a call those controls are locked; end the lesson to change them.

Selectable reasoning models in this trial:

- `gpt-6-luna` — recommended Live default
- `gpt-6.1-terra`
- `gpt-6-sol` — Live docs suggest this for harder backend tasks
- `gpt-6.1-sol`
- `gpt-6.2-sol`
- `gpt-6-astra`
- `gpt-6.2-astra`
- `gpt-6.3-astra`

The **Price** button opens a comparison of current GPT-Live session rates and Standard short-context rates for these reasoning models.

## What this trial covers

| Capability | In this trial? |
| --- | --- |
| Dominoes / General mode switch | Yes. Default is Dominoes. Locked during a lesson. Same features in both modes. |
| Live voice conversation | Yes, on 1.1 or 1.2 |
| GPT-Live 1.2 camera or screen video | Yes, when GPT-Live 1.2 is selected. Camera and screen are mutually exclusive and can be switched during the lesson. |
| Typed questions + live captions | Yes, as Live context injects — not Realtime chat turns |
| Session cost / duration meter | Yes |
| Reasoning / thinking summaries | Yes, when the toggle is on |
| Delegation to a selected reasoning model | Yes, when the toggle is on. Default is GPT-6 Luna. |
| Price comparison modal | Yes |
| Tools / function calling / web search | No |

## Billing

Two separate bills, one API key:

- **Voice (`gpt-live-1.1` or `gpt-live-1.2`)**: **$0.05 per minute**, billed per second. Idle time in an open session still counts.
- **Video (`gpt-live-1.2`)**: an extra **$0.02 per minute** only while the camera or screen is sharing, for **$0.07 per minute** total during that time.
- **Reasoning**: token usage from delegated Responses calls, billed at the selected model’s current Responses rates. The on-page dollar figure is a rough estimate. Open **Price** for the current comparison table.

The usage panel adds those together. Duration comes from official Live snapshots (`session.usage.updated`, then `session.closed`). Those snapshots are cumulative; they are not amounts to add together. Video time in the estimate is measured locally while the camera or screen track is live.

Creating a WebRTC session bills about 15 seconds of voice time during initialization. OpenAI credits that against the running session, so do not add another 15 seconds on top of the reported duration.

## Usage meter

- **Estimated USD** = voice time + camera or screen time on 1.2 + delegated reasoning-model tokens (if any)
- **Billed time** from Live usage events
- **Context** occupancy from `context_window.usage_ratio`
- **Backend tokens** from nested `response.completed` events
- **Reasoning** captions from `session.delegation.created` and `response.reasoning_summary_text.delta`

End the lesson with **End lesson** so the client can receive `session.closed` and freeze the final billed seconds.

## How it works

1. The browser builds a WebRTC peer connection and an `oai-events` data channel. A 1.2 session also adds a send-only video transceiver before the offer.
2. `POST /api/session` sends the SDP offer plus `{ reasoning: true|false, reasoningModel, model: "gpt-live-1.1"|"gpt-live-1.2", tutorMode: "dominoes"|"tutor", voiceSettings }`.
3. The server posts to `https://api.openai.com/v1/live/sessions` with the selected Live model, the prompt for the selected tutor mode, and, if reasoning is on, `delegation.responses.model` set to the selected reasoning model.
4. The browser applies the SDP answer and waits for `session.started`.
5. Audio, captions, usage, and nested Responses events arrive over the data channel. In a 1.2 lesson, **Share camera** or **Share screen** attaches a video track with `replaceTrack()`. Switching sources replaces the track on the same sender, so the Live session stays connected.

The page also lets you type a question during a live session. GPT-Live does **not** accept Realtime’s `conversation.item.create`. Typed text is injected with `session.thinking.append` and `session.commentary.append` so the tutor can answer aloud. A voice-only app does not need this path.

Main files:

- `server.mjs` — local server, Live session creation, Dominoes or General prompts, model selection, optional Responses delegation
- `voice-settings.mjs` — voice setting choices, defaults, and prompts, shared by the page and the server
- `system-proxy.mjs` — routes the server's OpenAI request through the macOS system proxy when one is active
- `index.html` — voice UI, Dominoes / General mode switch, 1.1 / 1.2 model selection, reasoning-model selection, Price modal, camera or screen sharing, reasoning toggle, captions, usage meter

## Run it

You need an OpenAI API project with access to `gpt-live-1.1`, `gpt-live-1.2`, and the reasoning model you select. The default reasoning model is `gpt-6-luna`. Camera sharing needs a browser camera. Screen sharing needs Chrome or Safari on desktop, plus macOS Screen Recording permission for that browser.

1. Copy `.env.example` to `.env` and put your project API key in `OPENAI_API_KEY`. The server loads this file on startup. Uncommented values in `.env` override the same variable from your shell (for example `~/.zshrc`). Commented or missing keys still fall back to the shell.
2. Install packages:

   ```bash
   npm install
   ```

3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://127.0.0.1:3000](http://127.0.0.1:3000) or [http://localhost:3000](http://localhost:3000). The page starts in **Dominoes**. Switch to **General** if you want the blue General Tutor lesson. Reasoning is on by default, with **GPT-6 Luna** selected. Choose another reasoning model if you want. Select **GPT-Live 1.1** for an audio lesson, or **GPT-Live 1.2** to show the video panel. Use **Price** to compare current Live and reasoning-model rates. Select **Start voice lesson** and allow microphone access. In a 1.2 lesson, select **Share camera** or **Share screen**. You can switch between them without ending the lesson. Mode, Live model, and reasoning stay locked until the lesson ends.

Use `npm run dev` if you want the server to restart when `server.mjs` changes.

## VPN and proxy

Each time you start a lesson, the server checks the macOS system HTTPS proxy. If it is on and responding, the session request goes through it. Otherwise the server connects directly. You do not need to restart the server after turning a VPN on or off. The server terminal prints the route it used.

This covers only the request that creates the session. Audio and video go from the browser to OpenAI over WebRTC, which a system proxy usually does not carry. If the session is created but there is no sound on a network that needs a VPN, try the VPN's TUN mode.
