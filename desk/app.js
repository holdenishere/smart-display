const CONFIG = {
  SPOTIFY_CLIENT_ID: "",
  REDIRECT_URI: location.origin + location.pathname,
  WEATHER_LAT: null,
  WEATHER_LON: null,
  TEMP_UNIT: "F",
  AI_PROVIDER: "groq",
  AI_API_KEY: "",
  DEMO_MODE: true,
  GROQ_MODEL: "llama-3.1-8b-instant",
  GEMINI_MODEL: "gemini-2.5-flash",
};
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  put = (s, v) => ($(s).textContent = v),
  get = (k) => JSON.parse(localStorage.getItem("aura." + k) || "null"),
  save = (k, v) => localStorage.setItem("aura." + k, JSON.stringify(v)),
  cfg = { ...CONFIG, ...get("settings") },
  demo = cfg.DEMO_MODE,
  enc = encodeURIComponent;
let auth = get("auth"),
  refreshing,
  notice,
  screenName = "home",
  weatherText = "",
  end = get("end"),
  speaker = false,
  blocked = 0;
function toast(s) {
  clearTimeout(notice);
  put("output", s);
  $("output").hidden = false;
  notice = setTimeout(() => ($("output").hidden = true), 3800);
}
const fail = (e) => toast(e.message || String(e));
function fit() {
  $("main").scrollTop = 0;
  document.documentElement.style.setProperty(
    "--scale",
    Math.min(innerWidth / 960, innerHeight / 480),
  );
}
fit();
window.addEventListener("resize", fit);
function waves() {
  const c = $("#ambient canvas").getContext("2d");
  for (let [y, a, b, d, e, color] of [
    [303, 486, 540, 165, 178, "150,130,255"],
    [270, 560, 430, 188, 247, "100,143,255"],
    [417, 215, 597, 390, 273, "255,133,204"],
  ]) {
    let g = c.createLinearGradient(0, 0, 1152, 0);
    [0, 0.25, 0.6, 0.9, 1].forEach((t, i) =>
      g.addColorStop(
        t,
        "rgba(" + color + "," + [0.44, 0.22, 0.03, 0.2, 0.42][i] + ")",
      ),
    );
    c.strokeStyle = g;
    for (let i = 0; i < 120; i++) {
      c.globalAlpha = i === 0 ? 0.8 : 0.105 * (1 - i / 120);
      c.lineWidth = i === 0 ? 1 : 2;
      c.beginPath();
      c.moveTo(0, y + i);
      c.bezierCurveTo(360, a - i * 0.33, 670, b + i, 1152, d + i * 1.5);
      c.stroke();
    }
  }
}
waves();
function view(n) {
  $("main").scrollTop = 0;
  screenName = n;
  all("section").forEach((s) => s.classList.toggle("active", s.id === n));
  all("nav button").forEach((b, i) => {
    b.classList.toggle("selected", b.dataset.action === n);
    if (b.dataset.action === n)
      $("nav").style.setProperty("--tab", i * 132 + "px");
  });
  clock();
}
const btn = (action, icon, label = action) =>
  '<button data-action="' +
  action +
  '" aria-label="' +
  label +
  '" data-icon="' +
  icon +
  '"></button>';
all(".controls").forEach(
  (el, i) =>
    (el.innerHTML =
      '<input aria-label="Track position" type="range" class="seek" max="1000"><div class="times"><span></span><span></span></div><div class="transport">' +
      (i ? btn("shuffle", "shuffle") : btn("heart", "heart", "Like")) +
      btn("previous", "skip-back") +
      btn("toggle", "pause", "Play or pause") +
      btn("next", "skip-forward") +
      (i ? btn("repeat", "repeat") : btn("buddy", "sparkles", "AI Buddy")) +
      "</div>"),
);
all("[data-icon]").forEach((el) =>
  el.insertAdjacentHTML("afterbegin", icons[el.dataset.icon]),
);
const fmt = (s) =>
  Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
function clock() {
  let d = new Date(),
    h = d.getHours(),
    t = (h % 12 || 12) + ":" + String(d.getMinutes()).padStart(2, "0"),
    part = h < 12 ? "AM" : "PM";
  if ($("#clock").textContent !== t + part)
    $("#clock").innerHTML = t + "<span>" + part + "</span>";
  put(
    "#date",
    d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
    }),
  );
  let focus = get("focus");
  put(
    "#greeting",
    focus?.day === d.toDateString()
      ? focus.text
      : "Good " + (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening"),
  );
  put(
    "#status",
    screenName === "home"
      ? ""
      : t + " " + part + "   " + $("#degrees").textContent,
  );
  $("#timer").hidden = !end;
  if (end)
    put(
      "#timer",
      end > Date.now()
        ? fmt(Math.ceil((end - Date.now()) / 1000))
        : "Time’s up!",
    );
}
async function weather() {
  let f = cfg.TEMP_UNIT === "F",
    sample = cfg.WEATHER_LAT == null || cfg.WEATHER_LON == null;
  if (sample && !demo) {
    $("#sky").innerHTML = icons["cloud-sun"];
    put("#degrees", "");
    put("#forecast", "Set weather location");
    weatherText = "Enter coordinates in Settings.";
    return;
  }
  let [temp, high, low, code] = f ? [72, 76, 61, 2] : [22, 24, 16, 2];
  if (!sample) {
    try {
      let r = await fetch(
        "https://api.open-meteo.com/v1/forecast?" +
          new URLSearchParams({
            latitude: cfg.WEATHER_LAT,
            longitude: cfg.WEATHER_LON,
            current: "temperature_2m,weather_code",
            daily: "temperature_2m_max,temperature_2m_min",
            timezone: "auto",
            forecast_days: 1,
            temperature_unit: f ? "fahrenheit" : "celsius",
          }),
      );
      let { current, daily } = await r.json();
      temp = Math.round(current.temperature_2m);
      code = current.weather_code;
      high = Math.round(daily.temperature_2m_max[0]);
      low = Math.round(daily.temperature_2m_min[0]);
    } catch {
      weatherText = "Weather unavailable. Check network and coordinates.";
      put("#forecast", "Weather offline");
      put("#degrees", "");
      $("#sky").innerHTML = icons["cloud"];
      return;
    }
  }
  let [icon, name] =
    code === 0
      ? ["sun", "Clear"]
      : code < 3
        ? ["cloud-sun", "Partly cloudy"]
        : code === 3
          ? ["cloud", "Cloudy"]
          : code < 50
            ? ["cloud-fog", "Fog"]
            : code >= 95
              ? ["cloud-lightning", "Thunderstorms"]
              : (code >= 71 && code <= 77) || code >= 85
                ? ["cloud-snow", "Snow"]
                : ["cloud-rain", "Rain"];
  $("#sky").innerHTML = icons[icon];
  put("#degrees", temp + "°");
  $("#forecast").innerHTML =
    name + "<small>H: " + high + "°　L: " + low + "°</small>";
  weatherText =
    (sample ? "Demo weather • " : "") +
    name +
    ", " +
    temp +
    "°" +
    cfg.TEMP_UNIT +
    " today. High " +
    high +
    "°, low " +
    low +
    "°.";
}
const songs = [
  ["Daydream", "Luna Vale", "Afterglow"],
  ["Blue Hour", "North Pier", "Still Water"],
  ["Lo-fi Focus", "Sunday Tapes", "Quiet Room"],
].map(([name, artist, album], id) => ({
  name,
  artist,
  album,
  id,
  art: "cover.webp",
  duration: 214 + id * 13,
}));
let index = 0,
  track = demo ? songs[0] : null,
  playing = demo,
  position = demo ? 67 : 0,
  stamp = Date.now(),
  volume = 45,
  shuffle = false,
  repeat = "off",
  device = demo ? "Desk speakers" : "Devices",
  liked = false,
  likes = new Set(),
  artURL = "";
function now() {
  return Math.min(
    track?.duration || 0,
    position + (playing ? (Date.now() - stamp) / 1000 : 0),
  );
}
function setTime(v) {
  position = v;
  stamp = Date.now();
}
function range(el, v) {
  if (!el.matches(":active")) {
    el.value = v;
    paint(el);
  }
}
function paint(el) {
  el.style.setProperty("--p", (100 * el.value) / el.max + "%");
}
$("#volume").max = 100;
function progress() {
  let s = now(),
    d = track?.duration || 0;
  if (d && demo && playing && s >= d) {
    if (repeat === "track") setTime(0);
    else action("next");
    return;
  }
  all(".seek").forEach((el) => {
    range(el, d ? (s / d) * 1000 : 0);
    let row = el.nextElementSibling;
    row.firstChild.textContent = fmt(s);
    row.lastChild.textContent = fmt(d);
  });
}
function palette(url) {
  let style = $("main").style;
  style.setProperty("--blue", track ? "#5145ad" : "#263760");
  style.setProperty("--rose", track ? "#a44876" : "#383769");
  if (!url) return;
  let im = new Image();
  im.crossOrigin = "anonymous";
  im.onload = () => {
    if (url !== artURL) return;
    try {
      let c = document.createElement("canvas").getContext("2d");
      c.drawImage(im, 0, 0, 24, 24);
      let p = c.getImageData(0, 0, 24, 24).data,
        bins = Array(24).fill(0);
      for (let i = 0; i < p.length; i += 4) {
        let [r, g, b] = p.slice(i, i + 3),
          h =
            (Math.atan2(Math.sqrt(3) * (g - b), 2 * r - g - b) * 180) / Math.PI;
        bins[Math.round((h + 360) / 15) % 24] +=
          Math.max(r, g, b) - Math.min(r, g, b);
      }
      let pick = () => bins.indexOf(Math.max(...bins)),
        a = pick();
      if (!bins[a]) return;
      for (let j = -2; j <= 2; j++) bins[(a + j + 24) % 24] = 0;
      let b = bins[pick()] ? pick() : a + 4;
      if (a < 5 || a > 19) [a, b] = [b, a];
      style.setProperty("--blue", "hsl(" + a * 15 + ",52%,39%)");
      style.setProperty("--rose", "hsl(" + b * 15 + ",49%,44%)");
    } catch {}
  };
  im.src = url;
}
function render() {
  document.body.classList.toggle("live", playing);
  put(
    "#playing",
    playing
      ? "Now playing"
      : track
        ? "Paused"
        : auth
          ? "Spotify idle"
          : "Connect Spotify",
  );
  all("h2").forEach((e) => (e.textContent = track?.name || "Nothing playing"));
  all(".info small,.album small").forEach(
    (e, i) =>
      (e.textContent = track
        ? track.artist + (i ? " · " + track.album : "")
        : auth
          ? "Open Spotify on a device"
          : "Tap play to connect"),
  );
  let url = track?.art || "";
  if (artURL !== url || !$("img").getAttribute("src")) {
    artURL = url;
    all("img").forEach((el) => (el.src = url || "cover.webp"));
    palette(url);
  }
  all("img").forEach(
    (el) =>
      (el.style.filter = demo
        ? "hue-rotate(" + index * -42 + "deg)"
        : track
          ? ""
          : "grayscale(1)"),
  );
  all("[data-action=toggle]").forEach(
    (e) => (e.innerHTML = icons[playing ? "pause" : "play"]),
  );
  $("[data-action=heart]").classList.toggle("liked", liked);
  $("[data-action=shuffle]").classList.toggle("on", shuffle);
  let r = $("[data-action=repeat]");
  r.classList.toggle("on", repeat !== "off");
  r.innerHTML = icons[repeat === "track" ? "repeat-1" : "repeat"];
  $("#device").innerHTML = icons.speaker;
  $("#device").append(device);
  range($("#volume"), volume);
  progress();
}
const base64 = (bytes) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
const random = () => base64(crypto.getRandomValues(new Uint8Array(48)));
async function login() {
  if (!cfg.SPOTIFY_CLIENT_ID) {
    settings();
    throw Error("Enter your Spotify client ID first");
  }
  let verifier = random(),
    state = random();
  sessionStorage.setItem("aura.pkce", JSON.stringify({ verifier, state }));
  let challenge = base64(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier)),
  );
  location.assign(
    "https://accounts.spotify.com/authorize?" +
      new URLSearchParams({
        client_id: cfg.SPOTIFY_CLIENT_ID,
        response_type: "code",
        redirect_uri: cfg.REDIRECT_URI,
        state,
        scope:
          "user-read-playback-state user-modify-playback-state user-library-read user-library-modify playlist-read-private",
        code_challenge_method: "S256",
        code_challenge: challenge,
      }),
  );
}
async function token(params) {
  let r = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      body: new URLSearchParams({
        ...params,
        client_id: cfg.SPOTIFY_CLIENT_ID,
      }),
    }),
    j = await r.json();
  if (!r.ok) {
    if (r.status === 400) {
      auth = null;
      save("auth", null);
    }
    throw Error(j.error_description || "Reconnect Spotify");
  }
  auth = {
    ...j,
    refresh_token: j.refresh_token || auth?.refresh_token,
    expires: Date.now() + j.expires_in * 1000,
  };
  save("auth", auth);
}
async function api(path, method = "GET", body, retry = true) {
  if (!auth) throw Error("Connect Spotify in Settings");
  if (Date.now() < blocked)
    throw Error("Spotify rate limit. Try again shortly.");
  if (auth.expires < Date.now() + 60000)
    await (refreshing ||
      (refreshing = token({
        grant_type: "refresh_token",
        refresh_token: auth.refresh_token,
      }).finally(() => (refreshing = null))));
  let r = await fetch("https://api.spotify.com/v1/" + path, {
    method,
    headers: {
      Authorization: "Bearer " + auth.access_token,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
  if (r.status === 401 && retry) {
    auth.expires = 0;
    return api(path, method, body, false);
  }
  if (r.status === 429)
    blocked = Date.now() + 1000 * (Number(r.headers.get("Retry-After")) || 30);
  if (r.status === 204) return null;
  let data = await r.text(),
    j = data ? JSON.parse(data) : null;
  if (!r.ok)
    throw Error(
      r.status === 404
        ? "Start playback on a Spotify Connect device first"
        : j?.error?.message || "Spotify error " + r.status,
    );
  return j;
}
let pollId,
  polling = false;
function normal(t) {
  return {
    name: t.name,
    artist:
      t.artists?.map((a) => a.name).join(", ") || t.show?.name || "Spotify",
    album: t.album?.name || "",
    duration: t.duration_ms / 1000,
    id: t.id,
    uri: t.uri,
    art: (t.album || t).images?.[0]?.url,
  };
}
async function poll() {
  if (demo || !auth || polling) return;
  clearTimeout(pollId);
  polling = true;
  let delay = 15000;
  try {
    if (document.hidden || Date.now() < blocked) return;
    let j = await api("me/player"),
      old = track?.uri;
    track = j?.item ? normal(j.item) : null;
    playing = !!(track && j.is_playing);
    setTime((j?.progress_ms || 0) / 1000);
    device = j?.device?.name || "Devices";
    volume = j?.device?.volume_percent ?? 0;
    shuffle = j?.shuffle_state;
    repeat = j?.repeat_state || "off";
    if (old !== track?.uri) {
      liked = false;
      if (track?.uri)
        liked = (
          await api("me/library/contains?uris=" + enc(track.uri)).catch(() => [
            false,
          ])
        )[0];
    }
    render();
    delay = playing ? 3000 : 12000;
  } catch (e) {
    playing = false;
    render();
    fail(e);
    delay = 30000;
  } finally {
    polling = false;
    pollId = setTimeout(poll, delay);
  }
}
async function action(n, value) {
  if (!demo && !auth) {
    await login();
    return;
  }
  if (n === "toggle") n = playing ? "pause" : "play";
  if (n === "heart") {
    if (!track) throw Error("Choose a track first");
    if (!demo)
      await api("me/library?uris=" + enc(track.uri), liked ? "DELETE" : "PUT");
    else if (liked) likes.delete(index);
    else likes.add(index);
    liked = !liked;
    render();
    return;
  }
  let nextRepeat = { off: "context", context: "track", track: "off" }[repeat];
  if (demo) {
    setTime(now());
    if (n === "play" || n === "pause") playing = n === "play";
    if (["next", "previous", "launch"].includes(n)) {
      index =
        n === "launch"
          ? value
          : (index +
              (n === "previous"
                ? 2
                : shuffle
                  ? 1 + Math.floor(Math.random() * 2)
                  : 1)) %
            3;
      track = songs[index];
      liked = likes.has(index);
      playing = true;
      setTime(0);
    }
    if (n === "volume") volume = value;
    if (n === "seek") setTime(value);
    if (n === "repeat") repeat = nextRepeat;
    if (n === "shuffle") shuffle = !shuffle;
    if (n === "transfer") device = value;
    render();
    return;
  }
  let path =
    {
      volume: "volume?volume_percent=" + value,
      seek: "seek?position_ms=" + Math.round(value * 1000),
      repeat: "repeat?state=" + nextRepeat,
      shuffle: "shuffle?state=" + !shuffle,
      launch: "play",
    }[n] || n;
  if (n === "transfer")
    await api("me/player", "PUT", { device_ids: [value], play: true });
  else
    await api(
      "me/player/" + path,
      ["next", "previous"].includes(n) ? "POST" : "PUT",
      n === "launch"
        ? value.startsWith("spotify:track:")
          ? { uris: [value] }
          : { context_uri: value }
        : undefined,
    );
  clearTimeout(pollId);
  pollId = setTimeout(poll, 450);
}
all("input[type=range]").forEach((el) => {
  el.oninput = () => paint(el);
  el.onchange = () => {
    let v = Number(el.value);
    (el.id
      ? action("volume", v)
      : action("seek", (v * (track?.duration || 0)) / 1000)
    ).catch(fail);
  };
});
function panel(name, html = "") {
  put("#heading", name);
  $("aside").hidden = false;
  $("#panel").innerHTML = html;
  $("#panel").scrollTop = 0;
}
function choice(name, fn) {
  let b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => Promise.resolve().then(fn).catch(fail);
  $("#panel").append(b);
}
function closePanel() {
  $("aside").hidden = true;
  $("#panel").replaceChildren();
}
function settings() {
  panel(
    "Desk settings" +
      (demo ? " · Demo mode" : auth ? " · Connected" : " · Offline"),
    '<div class="grid"></div>',
  );
  let fields = {
      DEMO_MODE: ["Demo mode", ["true", "false"]],
      SPOTIFY_CLIENT_ID: ["Spotify client ID"],
      WEATHER_LAT: ["Latitude", "number"],
      WEATHER_LON: ["Longitude", "number"],
      TEMP_UNIT: ["Temperature", ["F", "C"]],
      AI_PROVIDER: ["AI provider", ["groq", "gemini"]],
      AI_API_KEY: ["API key · this session", "password"],
      FOCUS: ["Today’s focus"],
    },
    inputs = {};
  for (let [k, [label, type]] of Object.entries(fields)) {
    let l = document.createElement("label");
    l.textContent = label;
    let el = (inputs[k] = document.createElement(
      Array.isArray(type) ? "select" : "input",
    ));
    if (Array.isArray(type)) type.forEach((v) => el.add(new Option(v, v)));
    else el.type = type || "text";
    el.autocomplete = "off";
    el.value =
      k === "AI_API_KEY"
        ? sessionStorage.getItem("aura.key." + cfg.AI_PROVIDER) || ""
        : k === "FOCUS"
          ? get("focus")?.day === new Date().toDateString()
            ? get("focus").text
            : ""
          : (cfg[k] ?? "");
    l.append(el);
    $(".grid").append(l);
  }
  inputs.AI_PROVIDER.onchange = () =>
    (inputs.AI_API_KEY.value =
      sessionStorage.getItem("aura.key." + inputs.AI_PROVIDER.value) || "");
  function apply(connect) {
    let data = Object.fromEntries(
      Object.entries(inputs).map(([k, v]) => [k, v.value.trim()]),
    );
    let { AI_API_KEY, FOCUS, ...opts } = data;
    for (let k of ["WEATHER_LAT", "WEATHER_LON"]) {
      opts[k] = data[k] === "" ? null : Number(data[k]);
      if (Math.abs(opts[k]) > (k === "WEATHER_LAT" ? 90 : 180))
        throw Error("Invalid coordinates");
    }
    if ((opts.WEATHER_LAT === null) !== (opts.WEATHER_LON === null))
      throw Error("Enter both coordinates");
    opts.DEMO_MODE = !connect && opts.DEMO_MODE === "true";
    if (connect && !opts.SPOTIFY_CLIENT_ID)
      throw Error("Enter a Spotify client ID");
    if (opts.SPOTIFY_CLIENT_ID !== cfg.SPOTIFY_CLIENT_ID) save("auth", null);
    save(
      "focus",
      FOCUS
        ? { day: new Date().toDateString(), text: FOCUS.slice(0, 36) }
        : null,
    );
    sessionStorage.setItem("aura.key." + opts.AI_PROVIDER, AI_API_KEY);
    save("settings", opts);
    Object.assign(cfg, opts);
    if (connect) return login();
    location.reload();
  }
  choice("Save settings", () => apply(false));
  choice("Save & connect Spotify", () => apply(true));
  if (auth)
    choice("Disconnect Spotify", () => {
      save("auth", null);
      location.reload();
    });
  $("#panel").insertAdjacentHTML(
    "beforeend",
    '<p>Blank coordinates use sample weather in demo. <a href="https://open-meteo.com/" target="_blank" rel="noopener">Weather by Open-Meteo</a></p>',
  );
}
async function search(q, type = "track,artist,playlist") {
  if (demo)
    return songs
      .map((s, id) => ({ ...s, uri: id }))
      .filter((t) =>
        (t.name + " " + t.artist).toLowerCase().includes(q.toLowerCase()),
      );
  let data = await api("search?" + new URLSearchParams({ q, type, limit: 6 }));
  return type
    .split(",")
    .flatMap((t) =>
      (data[t + "s"]?.items || [])
        .filter(Boolean)
        .map((s) => ({ ...s, artist: s.artists?.[0]?.name || t })),
    );
}
function results(items) {
  if (!items.length) $("#panel").append("No results");
  for (let item of items)
    choice(item.name + " · " + item.artist, async () => {
      await action("launch", item.uri);
      closePanel();
    });
}
async function openList(n) {
  if (n === "devices") {
    panel("Play on");
    let list = demo
      ? ["Desk speakers", "Phone", "PC"].map((name) => ({ name, id: name }))
      : (await api("me/player/devices")).devices.filter(
          (d) => d.id && !d.is_restricted,
        );
    if (!list.length) $("#panel").append("Open Spotify on a device first.");
    list.forEach((d) =>
      choice((d.name === device ? "✓  " : "") + d.name, async () => {
        await action("transfer", d.id);
        closePanel();
      }),
    );
  } else if (n === "queue") {
    panel("Up next");
    results(
      demo
        ? [1, 2].map((i) => ({
            ...songs[(index + i) % 3],
            uri: (index + i) % 3,
          }))
        : (await api("me/player/queue")).queue
            .filter((t) => t.type === "track")
            .map(normal),
    );
  } else {
    panel(
      "Search music",
      '<form><input required placeholder="Song, artist or playlist"><button aria-label="Search">' +
        icons.search +
        "</button></form>",
    );
    let f = $("#panel form");
    f.onsubmit = async (e) => {
      e.preventDefault();
      try {
        let items = await search(f.firstChild.value);
        if (f.isConnected) {
          $("#panel").replaceChildren(f);
          results(items);
        }
      } catch (e) {
        fail(e);
      }
    };
    f.firstChild.focus();
    if (demo) results(await search(""));
  }
}
async function askAI(q) {
  let g = cfg.AI_PROVIDER === "groq",
    key =
      sessionStorage.getItem("aura.key." + cfg.AI_PROVIDER) || cfg.AI_API_KEY;
  if (!key)
    return "Add a session API key in Settings for general questions. Music, weather, timers and basic math work locally.";
  let prompt =
    "Answer concisely in plain text, under 75 words. No browsing or device access. Never claim to perform actions.\n" +
    q;
  let r = await fetch(
    g
      ? "https://api.groq.com/openai/v1/chat/completions"
      : "https://generativelanguage.googleapis.com/v1beta/models/" +
          cfg.GEMINI_MODEL +
          ":generateContent",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(g ? { Authorization: "Bearer " + key } : { "x-goog-api-key": key }),
      },
      body: JSON.stringify(
        g
          ? {
              model: cfg.GROQ_MODEL,
              messages: [{ role: "user", content: prompt }],
            }
          : { contents: [{ parts: [{ text: prompt }] }] },
      ),
    },
  );
  if (!r.ok)
    throw Error(
      "AI request failed (" + r.status + "). Check the key, model and quota.",
    );
  let data = await r.json();
  return (
    (g
      ? data.choices[0].message.content
      : data.candidates?.[0]?.content.parts[0].text) || "No answer returned."
  );
}
async function intent(q) {
  let m,
    tag = demo ? "Demo · " : "Spotify · ";
  if (
    /^(pause|skip|next|previous|resume|play)( track| music| song)?[.!]?$/i.test(
      q,
    )
  ) {
    let n = q.toLowerCase().split(/[^a-z]/)[0];
    await action({ skip: "next", resume: "play" }[n] || n);
    return tag + n;
  }
  if ((m = q.match(/volume\D*(\d{1,3})/i))) {
    let v = Math.min(100, +m[1]);
    await action("volume", v);
    return tag + "Volume " + v + "%";
  }
  if (q === "Lo-fi focus")
    q = demo ? "play Lo-fi Focus" : "play playlist lo-fi focus";
  if ((m = q.match(/^play (?:(artist|playlist|track|song) )?(.+)/i))) {
    let t = m[1]?.toLowerCase(),
      items = await search(m[2], t === "song" ? "track" : t),
      item =
        items.find((i) => i.name.toLowerCase() === m[2].toLowerCase()) ||
        items[0];
    if (!item)
      return demo
        ? "Try Daydream, Blue Hour or Lo-fi Focus in demo mode."
        : "No matches found.";
    await action("launch", item.uri);
    return tag + item.name + " · " + item.artist;
  }
  if (/weather|temperature/i.test(q)) return weatherText || "Checking weather…";
  if (/cancel timer/i.test(q)) {
    save("end", (end = null));
    clock();
    return "Timer canceled.";
  }
  if (/timer/i.test(q) && (m = q.match(/(\d+)\s*([smh])/i))) {
    end =
      Date.now() +
      Number(m[1]) * { h: 3600, m: 60, s: 1 }[m[2].toLowerCase()] * 1000;
    save("end", end);
    clock();
    return "Timer set for " + m[0] + ". Tap the countdown to cancel.";
  }
  if (
    (m = q.match(/^(?:set )?(?:today.s |daily )?focus(?: on| is|:)?\s+(.+)/i))
  ) {
    save("focus", { day: new Date().toDateString(), text: m[1].slice(0, 36) });
    clock();
    return "Today’s focus • " + m[1].slice(0, 36);
  }
  if (/my focus/i.test(q))
    return get("focus")?.day === new Date().toDateString()
      ? get("focus").text
      : "Try “Focus on project review”.";
  if (
    (m = q.match(
      /^(?:what(?: is|’s|'s) |calculate )?(-?\d*\.?\d+)\s*([+*/x×÷-])\s*(-?\d*\.?\d+)\??$/i,
    ))
  ) {
    let a = +m[1],
      b = +m[3],
      v = { "+": a + b, "-": a - b, "/": a / b, "÷": a / b }[m[2]] ?? a * b;
    return Number.isFinite(v)
      ? String(+v.toPrecision(12))
      : "Cannot divide by zero.";
  }
  return askAI(q);
}
async function ask(q) {
  put("#answer", "Thinking…");
  try {
    let s = await intent(q.trim().replace(/^please /i, ""));
    put("#answer", s);
    if (speaker) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(s));
    }
  } catch (e) {
    put("#answer", e.message);
  }
}
$("#buddy form").onsubmit = (e) => {
  e.preventDefault();
  ask($("#question").value);
  $("#question").value = "";
  $("#question").blur();
};
all("#chips button").forEach((b) => (b.onclick = () => ask(b.textContent)));
document.addEventListener("click", async (e) => {
  let b = e.target.closest("[data-action]");
  if (!b) return;
  let n = b.dataset.action;
  try {
    if (["home", "music", "buddy"].includes(n)) return view(n);
    if (n === "close") return closePanel();
    if (n === "settings") return settings();
    if (n === "weather") {
      panel("Weather");
      $("#panel").append(weatherText);
      choice("Weather settings", settings);
      return;
    }
    if (n === "night") {
      save("night", document.body.classList.toggle("night"));
      return;
    }
    if (n === "timer") {
      save("end", (end = null));
      clock();
      return;
    }
    if (n === "speech") {
      if (!window.speechSynthesis) throw Error("Speech output unavailable");
      speaker = !speaker;
      b.classList.toggle("on", speaker);
      if (!speaker) speechSynthesis.cancel();
      return;
    }
    if (n === "voice") {
      let Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!Rec) throw Error("Voice unavailable. Use the keyboard.");
      let rec = new Rec();
      rec.lang = "en-US";
      rec.onresult = (e) => ask(e.results[0][0].transcript);
      rec.onerror = () =>
        put("#answer", "Microphone unavailable. Type your question instead.");
      rec.start();
      put("#answer", "Listening…");
      return;
    }
    if (["devices", "search", "queue"].includes(n)) return await openList(n);
    await action(n);
  } catch (e) {
    fail(e);
  }
});
async function start() {
  document.body.classList.toggle("night", !!get("night"));
  view("home");
  render();
  weather();
  setInterval(weather, 900000);
  setInterval(() => {
    clock();
    progress();
  }, 1000);
  let p = new URLSearchParams(location.search);
  if (p.has("code") || p.has("error")) {
    history.replaceState(null, "", location.pathname);
    let pair = JSON.parse(sessionStorage.getItem("aura.pkce") || "null");
    sessionStorage.removeItem("aura.pkce");
    if (!pair || p.get("state") !== pair.state || !p.has("code"))
      throw Error("Sign-in canceled or expired. Try connecting again.");
    await token({
      grant_type: "authorization_code",
      code: p.get("code"),
      redirect_uri: cfg.REDIRECT_URI,
      code_verifier: pair.verifier,
    });
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) poll();
  });
  poll();
}
start().catch(fail);
