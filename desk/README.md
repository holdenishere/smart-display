# Aura · Desk Buddy

Open https://holdenishere.github.io/smart-display/desk/ in landscape. This is a static Spotify Connect controller, clock and assistant. No build, backend or Home Assistant required.

## Setup

1. Use the gear at lower right. Demo starts with silent simulated playback, three example tracks and sample weather. Enter decimal latitude and longitude (negative for west or south) and choose F or C for live [Open-Meteo](https://open-meteo.com/) data every 15 minutes. The device clock supplies local time. Settings apply only to this browser.
2. In the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard) create an app for Web API. Register the exact HTTPS redirect below, including the trailing slash. Copy the client ID only. Spotify playback control requires Premium. Add any additional permitted test users in the developer dashboard.
   
   https://holdenishere.github.io/smart-display/desk/

3. In WallPanel enter the client ID in the gear panel and scroll inside it to **Save & connect Spotify**. This turns demo off. Complete consent in the same browser session. PKCE uses Web Crypto, session storage for the verifier and local storage for refreshed tokens. Start music in Spotify on a phone, PC or speaker. Select the device pill in Music to transfer playback to an available Connect device. WallPanel itself does not stream audio. Some devices block volume control. If login opens externally or WebView blocks authentication, use a supported browser that keeps the entire sign-in flow in one session. Sign-in on a different device will not carry over.
4. For general questions, create a key on the [Groq console](https://console.groq.com/keys) using its free tier if available. Alternatively use [Google AI Studio](https://aistudio.google.com/apikey) and choose Gemini. Select the provider, paste your key into the session field and save. Never commit keys or Spotify secrets. Closing the session clears the AI key. If a model is retired, update its model ID in CONFIG. Provider quotas and eligibility apply.
5. In WallPanel set the dashboard URL above, landscape, full screen/immersive, default zoom, JavaScript and DOM storage on. Enable keep-screen-on while powered if available. Leave hardware acceleration on, disable scheduled reloads and avoid cache or storage clearing on wake. Use the moon to dim or restore. On slower hardware enable reduced motion in Android. Keep the app foregrounded for timers. Keyboard, speech and screen wake support depend on the installed WebView and firmware.

## Buddy

Try “play artist Tycho”, “play playlist focus”, “pause”, “skip”, “turn volume to 40%”, “weather today”, “18 * 7”, “timer 25m” or “focus on writing”. Tap a countdown to cancel or dismiss it. Timers are visual. The daily focus replaces the greeting until the day changes. The speaker toggles spoken answers and the mic starts a single request when supported.

Music commands, timers, weather and basic arithmetic use local rules. Other questions and pasted text go to the selected AI provider for short answers or summaries. No live web browsing. Voice recognition may use the device vendor’s cloud. Use a trusted browser and origin only. Other scripts hosted on this same GitHub Pages origin can access browser storage. Disconnect Spotify in Settings and revoke access in Spotify when retiring the device.

## Local testing

Serve this folder with python -m http.server 8080 --bind 127.0.0.1 and visit http://127.0.0.1:8080/ on the same computer. Register that exact loopback URL separately for local OAuth. The top of app.js holds all defaults. Saved settings override defaults. Lucide icon licenses are in icons-license.txt.
 
## Glass and icons

The entire interface uses [Glisse](https://github.com/0kzh/glisse) with [Lucide](https://lucide.dev/icons/) icons. The ambient mesh is the marked backdrop. The cards and navigation retain refraction. Groups of nested controls keep Glisse frost and highlights with refraction disabled to limit rendering cost. The project skill is in .agents/skills/glisse.

The editable UI source is glass.jsx. app.js holds configuration, Spotify, weather and assistant logic. Static hosting requires no build. Rebuild after editing the JSX with the following commands from desk/

    npm install --no-save glisse@1.0.4 react@19.3.1 react-dom@19.3.1 lucide-react@1.98.0 esbuild@0.28.2
    npx esbuild glass.jsx --bundle --minify --target=chrome88 --outfile=glass.js

Third-party license notices are in glass-licenses.txt and icons-license.txt.
