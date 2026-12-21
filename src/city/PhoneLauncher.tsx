import { useId, useRef, useState, type ComponentProps } from "react";
import {
  Bell,
  Check,
  CheckCheck,
  ChevronRight,
  CloudRain,
  Palette,
  PartyPopper,
  Search,
  Sun,
  X,
} from "lucide-react";
import type { Phone } from "./Phone";
import { events } from "./control";
import { funds } from "./progress";
import {
  dock,
  notifications,
  screens,
  searchApps,
  type Destination,
  type PhoneApp,
} from "./phoneModel";

const themes = ["Harbor", "Sunset", "Midnight"] as const;
const festivalSteps = {
  plan: "Plan a shipment",
  deliver: "Delivery in progress",
  compare: "Compare demand",
  review: "Review results",
  done: "Festival complete",
};
type Theme = (typeof themes)[number];
type Preferences = { theme: Theme; read: Partial<Record<Destination, string>> };
const storageKey = "ortel-city:phone:v1";

function preferences(): Preferences {
  const defaults: Preferences = { theme: "Harbor", read: {} };
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? "null");
    if (themes.includes(saved?.theme)) defaults.theme = saved.theme;
    if (saved?.read && typeof saved.read === "object") defaults.read = saved.read;
  } catch {
    // Storage may be unavailable in private windows or during server rendering.
  }
  return defaults;
}

type Open = (id: Destination) => void;
function icons(apps: readonly PhoneApp[], open: Open) {
  return apps.map(([id, label, Icon, color, keywords]) => (
    <button
      key={id}
      onClick={() => open(id)}
      title={id === "resume" || id === "events" ? keywords : label}
    >
      <i style={{ backgroundColor: color }}>
        <Icon aria-hidden="true" />
      </i>
      {label}
    </button>
  ));
}

function AppPages({ open }: { open: Open }) {
  const [page, setPage] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const prefix = useId();

  function jump(index: number) {
    const track = strip.current;
    if (!track) return;
    track.scrollLeft = index * track.clientWidth;
    setPage(index);
  }

  return (
    <section className="os-screens" aria-label="Phone apps">
      <div className="os-tabs" ref={tabs} role="tablist" aria-label="App pages">
        {screens.map(({ name }, index) => (
          <button
            key={name}
            role="tab"
            id={prefix + "-tab-" + index}
            aria-selected={index === page}
            aria-controls={prefix + "-screen-" + index}
            tabIndex={page === index ? 0 : -1}
            onClick={() => jump(index)}
            onKeyDown={(e) => {
              const count = screens.length;
              let next;
              switch (e.key) {
                case "ArrowLeft":
                  next = (index + count - 1) % count;
                  break;
                case "ArrowRight":
                  next = (index + 1) % count;
                  break;
                case "Home":
                  next = 0;
                  break;
                case "End":
                  next = count - 1;
                  break;
                default:
                  return;
              }
              e.preventDefault();
              jump(next);
              tabs.current?.querySelectorAll("button")[next].focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className="os-strip"
        ref={strip}
        onScroll={({ currentTarget: track }) => {
          const next = Math.round(track.scrollLeft / track.clientWidth);
          if (next !== page && next >= 0 && next < screens.length) setPage(next);
        }}
      >
        {screens.map(({ name, apps }, index) => (
          <div
            className="phone-apps"
            key={name}
            role="tabpanel"
            id={prefix + "-screen-" + index}
            aria-labelledby={prefix + "-tab-" + index}
            inert={page !== index}
          >
            {icons(apps, open)}
          </div>
        ))}
      </div>
    </section>
  );
}

export function PhoneLauncher(props: ComponentProps<typeof Phone>) {
  const { progress, settings, event } = props;
  const [prefs, setPrefs] = useState(preferences);
  const [pane, setPane] = useState<"Notifications" | "Themes" | null>(null);
  const [query, setQuery] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const searching = !!query.trim();
  const results = searching ? searchApps(query) : [];
  const notes = notifications(event, progress);
  const unread = notes.filter(({ id, detail }) => prefs.read[id] !== detail).length;

  function save(next: Preferences) {
    setPrefs(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Keep controls functional without persistent storage.
    }
  }

  function markRead(items: typeof notes) {
    const read = { ...prefs.read };
    for (const { id, detail } of items) read[id] = detail;
    save({ ...prefs, read });
  }

  function open(id: Destination) {
    const note = notes.find((n) => n.id === id);
    if (note && prefs.read[id] !== note.detail) markRead([note]);
    if (id === "festival") return props.select("festival");
    if (id === "sal") return props.talk("Captain Sal");
    if (id === "photo") return props.photo();
    if (id === "aquarium" || id === "regatta") return props.launch(id);
    props.select(id);
  }

  function toggle(next: typeof pane) {
    setQuery("");
    setPane(pane === next ? null : next);
  }

  return (
    <div className="os-launcher" data-theme={prefs.theme}>
      <div className="os-tools">
        <div className="os-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={input}
            type="search"
            aria-label="Search apps"
            placeholder="Search apps"
            value={query}
            enterKeyHint="search"
            autoComplete="off"
            onChange={(e) => {
              setPane(null);
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing && results.length) {
                e.preventDefault();
                open(results[0][0]);
              }
            }}
          />
          {query && (
            <button
              aria-label="Clear search"
              title="Clear search"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              <X size={17} />
            </button>
          )}
        </div>
        <button
          title={pane === "Notifications" ? "Close notifications" : "Notifications"}
          aria-label={"Notifications, " + unread + " unread"}
          aria-expanded={pane === "Notifications"}
          onClick={() => toggle("Notifications")}
        >
          {pane === "Notifications" ? <X size={20} /> : <Bell size={20} />}
          {!!unread && <b aria-hidden="true">{unread}</b>}
        </button>
        <button
          title={pane === "Themes" ? "Close phone themes" : "Phone themes"}
          aria-label="Phone themes"
          aria-expanded={pane === "Themes"}
          onClick={() => toggle("Themes")}
        >
          {pane === "Themes" ? <X size={21} /> : <Palette size={21} />}
        </button>
      </div>
      {searching ? (
        <section className="os-sheet" aria-label="Search results">
          <h3 role="status">
            {results.length
              ? results.length + (results.length === 1 ? " result" : " results")
              : "No matching apps"}
          </h3>
          {results.map(([id, name, Icon, color]) => (
            <button key={id} onClick={() => open(id)}>
              <Icon size={20} color={color} /> {name} <ChevronRight size={18} />
            </button>
          ))}
        </section>
      ) : pane === "Notifications" ? (
        <section className="os-sheet" aria-label={pane}>
          <h3>
            {pane}
            <button disabled={!unread} onClick={() => markRead(notes)}>
              <CheckCheck size={17} /> {unread ? "Mark all read" : "All read"}
            </button>
          </h3>
          {notes.map(({ id, title, detail }) => (
            <button key={id} onClick={() => open(id)}>
              {prefs.read[id] !== detail && <b>New</b>}
              <span>
                {title}
                <small>{detail}</small>
              </span>
              <ChevronRight size={18} />
            </button>
          ))}
        </section>
      ) : pane === "Themes" ? (
        <section className="os-sheet" aria-label={pane}>
          <h3>Phone themes</h3>
          {themes.map((theme) => (
            <button
              key={theme}
              aria-pressed={prefs.theme === theme}
              onClick={() => save({ ...prefs, theme })}
            >
              <i className="os-swatch" data-theme={theme} />
              {theme}
              {prefs.theme === theme && <Check size={19} />}
            </button>
          ))}
        </section>
      ) : (
        <>
          <div className="os-forecast">
            {settings.rain ? <CloudRain size={18} /> : <Sun size={18} />}
            {settings.rain ? "Rain" : "Clear"}
            <span>{events[event] ?? "Harbor Square"}</span>
            <b>{funds(progress.journey, progress.coins.length)} ¢</b>
          </div>
          <button className="os-festival" onClick={() => open("festival")}>
            <PartyPopper size={24} />
            <span>
              Harbor Festival
              <small>{festivalSteps[progress.journey.festival.stage]}</small>
            </span>
            <ChevronRight size={20} />
          </button>
          <AppPages open={open} />
        </>
      )}
      <nav className="phone-apps os-dock" aria-label="Dock">
        {icons(dock, open)}
      </nav>
    </div>
  );
}
