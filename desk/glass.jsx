import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Glass,
  TabBar,
  Modal,
  Slider,
  Button,
  Input,
  Switch,
  SegmentedControl,
  SearchField,
  Spinner,
} from "glisse";
import {
  House,
  Music2,
  Sparkles,
  Moon,
  Settings,
  Sun,
  CloudSun,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudSnow,
  CloudRain,
  Heart,
  SkipBack,
  SkipForward,
  Play,
  Pause,
  Shuffle,
  Repeat,
  Repeat1,
  Speaker,
  ListMusic,
  Volume1,
  Volume2,
  Search,
  Mic,
  ArrowUp,
  Timer,
  Headphones,
  Maximize2,
  AudioLines,
  Check,
} from "lucide-react";

const tabs = [
  { value: "home", label: "Home", icon: <House /> },
  { value: "music", label: "Music", icon: <Music2 /> },
  { value: "buddy", label: "AI Buddy", icon: <Sparkles /> },
];
const skies = {
  sun: Sun,
  "cloud-sun": CloudSun,
  cloud: Cloud,
  "cloud-fog": CloudFog,
  "cloud-lightning": CloudLightning,
  "cloud-snow": CloudSnow,
  "cloud-rain": CloudRain,
};
const show = (n) => {
  dialog = n;
  message = "";
  redraw();
};
const run = (n, v) => action(n, v).catch(fail);
function Key({ label, icon, fn, active, primary, children, ...props }) {
  return (
    <Button
      type="button"
      size="lg"
      aria-label={label}
      icon={icon}
      onClick={fn}
      variant={primary ? "filled" : "glass"}
      tint={active ? "#ff98c9" : undefined}
      {...props}
    >
      {children}
    </Button>
  );
}
function Scrub({ sound = false }) {
  const [held, set] = useState(null),
    pending = useRef();
  useEffect(() => () => clearTimeout(pending.current), []);
  const max = sound ? 100 : track?.duration || 1,
    v = held ?? (sound ? volume : now());
  function slide(value) {
    set(value);
    clearTimeout(pending.current);
    pending.current = setTimeout(async () => {
      await run(sound ? "volume" : "seek", value);
      set(null);
    }, 260);
  }
  const control = (
    <Slider
      aria-label={sound ? "Volume" : "Track position"}
      min={0}
      max={max}
      value={Math.min(v, max)}
      step={sound ? 1 : 0.1}
      onValueChange={slide}
    />
  );
  return sound ? (
    <div className="row volume">
      <Volume1 />
      {control}
      <Volume2 />
    </div>
  ) : (
    <div className="seek">
      {control}
      <div className="row times">
        <span>{fmt(v)}</span>
        <span>{fmt(track?.duration || 0)}</span>
      </div>
    </div>
  );
}
function Controls({ full = false, go }) {
  return (
    <>
      <Scrub key={track?.id} />
      <div data-glisse-refraction="off" className="row transport">
        {full ? (
          <Key
            label="Shuffle"
            icon={<Shuffle />}
            active={shuffle}
            fn={() => run("shuffle")}
          />
        ) : (
          <Key
            label="Like"
            active={liked}
            fn={() => run("heart")}
            icon={<Heart fill={liked ? "currentColor" : "none"} />}
          />
        )}
        <Key
          label="Previous"
          icon={<SkipBack fill="currentColor" />}
          fn={() => run("previous")}
        />
        <Key
          label={playing ? "Pause" : "Play"}
          className="play"
          primary
          icon={
            playing ? (
              <Pause fill="currentColor" />
            ) : (
              <Play fill="currentColor" />
            )
          }
          fn={() => run("toggle")}
        />
        <Key
          label="Next"
          icon={<SkipForward fill="currentColor" />}
          fn={() => run("next")}
        />
        {full ? (
          <Key
            label={"Repeat " + repeat}
            icon={repeat === "track" ? <Repeat1 /> : <Repeat />}
            active={repeat !== "off"}
            fn={() => run("repeat")}
          />
        ) : (
          <Key
            label="Ask Buddy"
            icon={<Sparkles />}
            fn={() => go("buddy")}
            className="glow"
          />
        )}
      </div>
    </>
  );
}
function Art({ full = false }) {
  return (
    <div className={full ? "album" : "row info"}>
      <img
        alt="Album artwork"
        src={track?.art || "cover.webp"}
        style={{
          filter: demo
            ? "hue-rotate(" + index * -42 + "deg)"
            : track
              ? "none"
              : "grayscale(1)",
          transform: playing ? "scale(1)" : "scale(.94)",
        }}
      />
      <div>
        <h2>{track?.name || "Nothing playing"}</h2>
        <small>
          {track
            ? track.artist + (full ? " · " + track.album : "")
            : auth
              ? "Open Spotify on a device"
              : "Tap play to connect"}
        </small>
      </div>
    </div>
  );
}
function Home({ go, time, part, date }) {
  const Sky = skies[forecast.icon],
    focus = get("focus"),
    h = date.getHours();
  return (
    <>
      <div className="left">
        <Glass className="hello">
          <i />
          {focus?.day === date.toDateString()
            ? focus.text
            : "Good " + (h < 12 ? "morning" : h < 18 ? "afternoon" : "evening")}
        </Glass>
        <div id="clock">
          {time}
          <span>{part}</span>
        </div>
        <div className="date">
          {date.toLocaleDateString("en-US", {
            weekday: "long",
            month: "long",
            day: "numeric",
          })}
        </div>
        <Glass
          className="weather row"
          role="button"
          tabIndex={0}
          interactive
          onClick={() => show("weather")}
          onKeyDown={(e) => {
            if (["Enter", " "].includes(e.key)) show("weather");
          }}
        >
          <Sky size={43} color="#ffdf99" />
          <strong>{forecast.degrees}</strong>
          <div>
            {forecast.name}
            <small>{forecast.limits}</small>
          </div>
        </Glass>
      </div>
      <Glass variant="regular" className="card homeCard">
        <header data-glisse-refraction="off" className="row">
          <AudioLines color="#ffbbdc" />
          <span>
            {playing
              ? "Now playing"
              : track
                ? "Paused"
                : auth
                  ? "Spotify idle"
                  : "Connect Spotify"}
          </span>
          <Key
            icon={<Maximize2 />}
            label="Expand music"
            fn={() => go("music")}
          />
        </header>
        <Art />
        <Controls go={go} />
      </Glass>
    </>
  );
}
function Player() {
  return (
    <>
      <Art full />
      <Glass variant="regular" className="card player">
        <header data-glisse-refraction="off" className="row">
          <Key icon={<Speaker />} fn={() => show("devices")}>
            <span className="truncate">{device}</span>
          </Key>
          <Key icon={<ListMusic />} fn={() => show("queue")}>
            Up next
          </Key>
        </header>
        <Controls full />
        <Scrub sound />
        <Key icon={<Search />} fn={() => show("search")}>
          Search music
        </Key>
      </Glass>
    </>
  );
}
function listen() {
  try {
    let Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Rec) throw Error();
    let rec = new Rec();
    rec.lang = "en-US";
    rec.onresult = (e) => ask(e.results[0][0].transcript);
    rec.onerror = () =>
      put("", "Microphone unavailable. Type your question instead.");
    rec.start();
    put("", "Listening…");
  } catch {
    toast("Voice unavailable. Use the keyboard.");
  }
}
function Buddy() {
  const [q, set] = useState("");
  return (
    <Glass className="card buddy" variant="regular">
      <header data-glisse-refraction="off" className="row">
        <Sparkles />
        AI Buddy
        <Key
          label="Read responses aloud"
          active={speaker}
          icon={<Volume2 />}
          fn={() => {
            if (!window.speechSynthesis)
              return toast("Speech output unavailable");
            speaker = !speaker;
            if (!speaker) speechSynthesis.cancel();
            redraw();
          }}
        />
      </header>
      <div id="answer" aria-live="polite">
        {answer}
      </div>
      <div data-glisse-refraction="off" className="row chips">
        {["Lo-fi focus", "Skip track", "Weather today", "25m timer"].map(
          (s, i) => (
            <Key
              key={s}
              icon={
                [<Headphones />, <SkipForward />, <CloudSun />, <Timer />][i]
              }
              fn={() => ask(s)}
            >
              {s}
            </Key>
          ),
        )}
      </div>
      <form
        data-glisse-refraction="off"
        className="row"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) ask(q);
          set("");
          document.activeElement.blur();
        }}
      >
        <Input
          size="lg"
          aria-label="Ask Buddy"
          value={q}
          onValueChange={set}
          placeholder="Ask a question or control your music…"
          required
        />
        <Key label="Speak" icon={<Mic />} fn={listen} />
        <Key primary label="Send" type="submit" icon={<ArrowUp />} />
      </form>
    </Glass>
  );
}
function Preferences() {
  const [fields, set] = useState(() => ({
    ...cfg,
    AI_API_KEY: sessionStorage.getItem("aura.key." + cfg.AI_PROVIDER) || "",
    FOCUS:
      get("focus")?.day === new Date().toDateString() ? get("focus").text : "",
  }));
  function update(k, v) {
    set({
      ...fields,
      [k]: v,
      ...(k === "AI_PROVIDER"
        ? { AI_API_KEY: sessionStorage.getItem("aura.key." + v) || "" }
        : {}),
    });
  }
  function field(k, label, type = "text") {
    return (
      <label>
        {label}
        <Input
          aria-label={label}
          autoComplete="off"
          type={type}
          step={type === "number" ? "any" : undefined}
          value={String(fields[k] ?? "")}
          onValueChange={(v) => update(k, v)}
        />
      </label>
    );
  }
  function segments(k, label, values) {
    return (
      <div>
        {label}
        <SegmentedControl
          aria-label={label}
          items={values.map(([value, label]) => ({ value, label }))}
          value={fields[k]}
          onValueChange={(v) => update(k, v)}
        />
      </div>
    );
  }
  function apply(connect) {
    let {
      AI_API_KEY,
      FOCUS,
      SPOTIFY_CLIENT_ID,
      WEATHER_LAT,
      WEATHER_LON,
      TEMP_UNIT,
      AI_PROVIDER,
      DEMO_MODE,
    } = fields;
    let opts = {
      SPOTIFY_CLIENT_ID: SPOTIFY_CLIENT_ID.trim(),
      WEATHER_LAT,
      WEATHER_LON,
      TEMP_UNIT,
      AI_PROVIDER,
      DEMO_MODE: !connect && DEMO_MODE,
    };
    for (let k of ["WEATHER_LAT", "WEATHER_LON"]) {
      opts[k] = opts[k] == null || opts[k] === "" ? null : Number(opts[k]);
      if (
        Number.isNaN(opts[k]) ||
        Math.abs(opts[k]) > (k === "WEATHER_LAT" ? 90 : 180)
      )
        return toast("Invalid coordinates");
    }
    if ((opts.WEATHER_LAT == null) !== (opts.WEATHER_LON == null))
      return toast("Enter both coordinates");
    if (connect && !opts.SPOTIFY_CLIENT_ID)
      return toast("Enter your Spotify client ID");
    if (opts.SPOTIFY_CLIENT_ID !== cfg.SPOTIFY_CLIENT_ID) save("auth", null);
    save(
      "focus",
      FOCUS.trim()
        ? { day: new Date().toDateString(), text: FOCUS.trim().slice(0, 36) }
        : null,
    );
    sessionStorage.setItem("aura.key." + AI_PROVIDER, AI_API_KEY.trim());
    save("settings", opts);
    Object.assign(cfg, opts);
    if (connect) login().catch(fail);
    else location.reload();
  }
  return (
    <>
      <div data-glisse-refraction="off" className="grid">
        <div className="row">
          Demo mode
          <Switch
            aria-label="Demo mode"
            checked={fields.DEMO_MODE}
            onCheckedChange={(v) => update("DEMO_MODE", v)}
          />
        </div>
        {field("SPOTIFY_CLIENT_ID", "Spotify client ID")}
        {field("WEATHER_LAT", "Latitude", "number")}
        {field("WEATHER_LON", "Longitude", "number")}
        {segments("TEMP_UNIT", "Temperature", [
          ["F", "°F"],
          ["C", "°C"],
        ])}
        {segments("AI_PROVIDER", "AI provider", [
          ["groq", "Groq"],
          ["gemini", "Gemini"],
        ])}
        {field("AI_API_KEY", "API key · this session", "password")}
        {field("FOCUS", "Today’s focus")}
      </div>
      <div className="row actions">
        <Button onClick={() => apply(false)}>Save settings</Button>
        <Button variant="filled" onClick={() => apply(true)}>
          Save & connect Spotify
        </Button>
      </div>
      {auth && (
        <Button
          destructive
          onClick={() => {
            save("auth", null);
            location.reload();
          }}
        >
          Disconnect Spotify
        </Button>
      )}
      <p>
        Blank coordinates use sample weather in demo.{" "}
        <a href="https://open-meteo.com/" target="_blank" rel="noopener">
          Open-Meteo
        </a>
      </p>
    </>
  );
}
function List({ mode }) {
  const [items, set] = useState(null),
    [q, query] = useState(""),
    devices = mode === "devices";
  async function load(term) {
    set(null);
    try {
      if (devices)
        set(
          demo
            ? ["Desk speakers", "Phone", "PC"].map((name) => ({
                name,
                id: name,
              }))
            : (await api("me/player/devices")).devices.filter(
                (d) => d.id && !d.is_restricted,
              ),
        );
      else if (mode === "queue")
        set(
          demo
            ? [1, 2].map((i) => ({
                ...songs[(index + i) % 3],
                uri: (index + i) % 3,
              }))
            : (await api("me/player/queue")).queue
                .filter((t) => t.type === "track")
                .map(normal),
        );
      else set(term || demo ? await search(term) : []);
    } catch (e) {
      set([]);
      fail(e);
    }
  }
  useEffect(() => {
    load("");
  }, []);
  return (
    <div data-glisse-refraction="off" className="list">
      {mode === "search" && (
        <form
          data-glisse-refraction="off"
          className="row"
          onSubmit={(e) => {
            e.preventDefault();
            load(q.trim());
          }}
        >
          <SearchField
            aria-label="Search music"
            placeholder="Song, artist or playlist"
            value={q}
            onValueChange={query}
          />
          <Button type="submit" aria-label="Search" icon={<Search />} />
        </form>
      )}
      {!items ? (
        <Spinner />
      ) : items.length ? (
        items.map((item, i) => (
          <Button
            key={i}
            icon={
              devices ? (
                item.name === device ? (
                  <Check />
                ) : (
                  <Speaker />
                )
              ) : (
                <Play />
              )
            }
            onClick={async () => {
              try {
                await action(
                  devices ? "transfer" : "launch",
                  devices ? item.id : item.uri,
                );
                if (dialog === mode) show("");
              } catch (e) {
                fail(e);
              }
            }}
          >
            <span className="result">
              {item.name}
              {!devices && " · " + item.artist}
            </span>
          </Button>
        ))
      ) : devices ? (
        "Open Spotify on a device first."
      ) : mode === "search" && !q ? (
        "Search by song, artist or playlist."
      ) : (
        "No results"
      )}
    </div>
  );
}
const titles = {
  settings: "Desk settings",
  weather: "Weather",
  devices: "Play on",
  search: "Search music",
  queue: "Up next",
};
function Desk() {
  const [page, go] = useState("home"),
    date = new Date(),
    h = date.getHours(),
    part = h < 12 ? "AM" : "PM",
    time = (h % 12 || 12) + ":" + String(date.getMinutes()).padStart(2, "0");
  return (
    <>
      <section key={page} className={page}>
        {page === "home" ? (
          <Home {...{ go, time, part, date }} />
        ) : page === "music" ? (
          <Player />
        ) : (
          <Buddy />
        )}
      </section>
      <footer className="row">
        <Key
          icon={document.body.classList.contains("night") ? <Sun /> : <Moon />}
          label="Night mode"
          fn={() => {
            save("night", document.body.classList.toggle("night"));
            redraw();
          }}
        />
        {page !== "home" && (
          <span>
            {time} {part}　{forecast.degrees}
          </span>
        )}
        <TabBar
          aria-label="Views"
          items={tabs}
          value={page}
          onValueChange={go}
          style={{ "--lg-tab-width": "126px", "--lg-tab-height": "52px" }}
        />
        {!!end && (
          <Key
            icon={<Timer />}
            fn={() => {
              save("end", (end = null));
              redraw();
            }}
          >
            {end > Date.now()
              ? fmt(Math.ceil((end - Date.now()) / 1000))
              : "Time’s up!"}
          </Key>
        )}
        <Key label="Settings" icon={<Settings />} fn={settings} />
      </footer>
      {message && !dialog && (
        <Glass className="notice" role="status">
          {message}
        </Glass>
      )}
      {dialog && (
        <Modal
          title={titles[dialog]}
          open
          size="lg"
          onOpenChange={(open) => {
            if (!open) show("");
          }}
        >
          {message && <div role="alert">{message}</div>}
          {dialog === "settings" ? (
            <Preferences />
          ) : dialog === "weather" ? (
            <div data-glisse-refraction="off" className="list">
              {weatherText}
              <Button onClick={settings}>Weather settings</Button>
            </div>
          ) : (
            <List mode={dialog} key={dialog} />
          )}
        </Modal>
      )}
    </>
  );
}
const root = createRoot(document.querySelector("#root"));
redraw = () => root.render(<Desk />);
redraw();
