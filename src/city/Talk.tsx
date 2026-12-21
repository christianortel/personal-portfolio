import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { chatter } from "./chatter";
import {
  Anchor,
  ArrowUpRight,
  Bike,
  BookOpen,
  Calculator,
  ChefHat,
  CircleDollarSign,
  Clapperboard,
  CloudRain,
  CodeXml,
  Eraser,
  FlaskConical,
  Flower2,
  Gamepad2,
  Globe,
  GraduationCap,
  Heart,
  CalendarClock,
  Gift,
  MessageCircle,
  Hammer,
  Moon,
  Music,
  Package,
  Palette,
  PenLine,
  Sandwich,
  Send,
  Shield,
  Sun,
  Ticket,
  Wrench,
  Dumbbell,
  Camera,
  Trophy,
  Timer,
  Medal,
  Library,
  type LucideIcon,
} from "lucide-react";
import { clockLabel } from "./control";
import { relationship, residentSchedule } from "./social";
import { conversationActivity, type SocialActivity } from "./socialActivity";
import { fishingKey, isNight, readLog } from "./fishing.ts";
import {
  contacts,
  converse,
  destinations,
  opening,
  restoreMemory,
  type CityContext,
  type Memory,
  type Reply,
} from "./conversation";
import "./talk.css";

type Props = CityContext & {
  onAction: (action: string) => void;
  onRecent?: (recent: SocialActivity | undefined) => void;
  onEngage?: (topic: string) => void;
  onOutcome?: (choice: 1 | 2) => void;
  onCollect?: (key: string) => void;
  onContact?: (name: string) => void;
  onAppointment?: (key: string) => void;
  effects?: number;
  audio?: () => AudioContext | null;
};
type Exchange = { question: string; reply: Reply; id: number };

const emblems: Record<string, LucideIcon> = {
  Ava: CircleDollarSign,
  Miles: Calculator,
  Jules: CodeXml,
  Nico: Gamepad2,
  Rae: Clapperboard,
  Sam: ChefHat,
  Mina: GraduationCap,
  Eli: Music,
  Jo: Package,
  Dev: Hammer,
  Tess: Shield,
  Kai: Flower2,
  Imani: Globe,
  Otis: FlaskConical,
  Bea: PenLine,
  Luca: Bike,
  Noor: Wrench,
  Max: Ticket,
  "Captain Sal": Anchor,
  Barry: Sandwich,
  Vincent: Palette,
  "Coach Atlas": Timer,
  "Max Power": Dumbbell,
  Dante: Medal,
  Nina: Trophy,
  "Professor Reed": Library,
  Gus: Camera,
};

function load(key: string) {
  try {
    return restoreMemory(window.localStorage.getItem(key));
  } catch {
    return undefined;
  }
}

function fishingBook() {
  try {
    return readLog(window.localStorage.getItem(fishingKey));
  } catch {
    return readLog();
  }
}

function save(key: string, memory?: Memory) {
  try {
    if (memory) window.localStorage.setItem(key, JSON.stringify(memory));
    else window.localStorage.removeItem(key);
    return true;
  } catch {
    return false;
  }
}

export default function Talk(props: Props) {
  return <Thread key={props.name} {...props} />;
}

function Thread({
  onAction,
  onRecent,
  onEngage,
  onOutcome,
  onCollect,
  onContact,
  onAppointment,
  audio,
  effects,
  ...city
}: Props) {
  const [book] = useState(() => city.book ?? fishingBook());
  const context = { ...city, book };
  const { name, action, hour, rain } = context;
  const key = "ortel-city:talk:v1:" + name;
  const [memory, remember] = useState(() => load(key));
  const [intro, setIntro] = useState(() => opening(context, memory));
  const [turns, setTurns] = useState<Exchange[]>([]);
  const [draft, write] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [local, setLocal] = useState(true);
  const log = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const Emblem = Object.hasOwn(emblems, name) ? emblems[name] : BookOpen;
  const Weather = rain ? CloudRain : isNight(hour) ? Moon : Sun;
  const person = contacts.find((c) => c.name === name);
  const latest = turns.at(-1)?.reply ?? intro;
  const plan = residentSchedule(name, hour, rain, context.event);
  const level = context.memory?.level ?? memory?.milestones?.length ?? 0;
  const sound = useRef(audio);
  useLayoutEffect(() => {
    sound.current = audio;
  }, [audio]);
  useEffect(() => {
    if (!sound.current) return;
    return chatter(sound.current, name, latest.text, effects);
  }, [name, latest, effects]);

  useLayoutEffect(() => {
    const element = log.current;
    if (!element) return;
    // Keep the beginning of long replies readable, including after rotation.
    function reveal() {
      if (!element) return;
      const latest = element.querySelector<HTMLElement>(".talk-pair:last-child .talk-in");
      element.scrollTop = latest ? latest.offsetTop - 8 : 0;
    }
    reveal();
    const observer = new ResizeObserver(reveal);
    observer.observe(element);
    return () => observer.disconnect();
  }, [turns]);

  function ask(value: string) {
    const question = value.trim();
    if (!question) return;
    const result = converse(context, question, memory);
    remember(result.memory);
    setLocal(save(key, result.memory));
    const recent = conversationActivity(name, result.memory.topic);
    if (recent) onRecent?.(recent);
    if (result.engage) onEngage?.(result.engage);
    if (result.engage === "outcome" && result.memory.choice) onOutcome?.(result.memory.choice);
    setTurns((previous) => [
      ...previous.slice(-19),
      { question, reply: result.reply, id: result.memory.turns },
    ]);
    setConfirm(false);
  }

  function reset() {
    const forget = context.recent?.kind === "conversation" && context.recent.name === name;
    if (forget) onRecent?.(undefined);
    setLocal(save(key));
    remember(undefined);
    setTurns([]);
    setIntro(opening(forget ? { ...context, recent: undefined } : context));
    write("");
    setConfirm(false);
    field.current?.focus({ preventScroll: true });
  }

  function response(reply: Reply) {
    const { contact, appointment, claim, reward } = reply;
    const request = context.social?.request;
    const collected = claim && context.social?.claims.includes(claim);
    return (
      <div className="talk-in">
        <span className="talk-seal">
          <Emblem aria-hidden size={18} />
        </span>
        <div>
          <div className="talk-by">
            <b>{name}</b> {person?.role}
          </div>
          <div className="talk-answer">{reply.text}</div>
          {reward && <strong className="talk-reward">{reward}</strong>}
          {claim && (
            <div role="status" className="talk-reward">
              {collected ? (
                <span>
                  Reward collected
                  {claim === "sal:rare"
                    ? " · Reef aquarium and fishing bonus"
                    : claim === "sal:regatta"
                      ? " · Driving bonus"
                      : ""}
                </span>
              ) : request?.key === claim && request.ready && onCollect ? (
                <button type="button" onClick={() => onCollect(claim)}>
                  <Gift size={16} aria-hidden /> Collect {request.coins} coins
                </button>
              ) : null}
            </div>
          )}
          {(reply.links.length > 0 || contact || appointment || collected) && (
            <div className="talk-links">
              {collected && name === "Captain Sal" && (
                <button type="button" onClick={() => ask("Your request")}>
                  {request ? "Next assignment" : "Skipper log"}
                </button>
              )}
              {appointment && onAppointment && (
                <button type="button" onClick={() => onAppointment(appointment.key)}>
                  <CalendarClock size={16} aria-hidden /> {appointment.label}
                </button>
              )}
              {contact && onContact && (
                <button type="button" onClick={() => onContact(contact)}>
                  <MessageCircle size={16} aria-hidden /> Message {contact}
                </button>
              )}
              {reply.links.map((id) => (
                <button key={id} type="button" onClick={() => onAction(id)}>
                  {destinations[id]}
                  <ArrowUpRight size={16} aria-hidden />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className="city-talk"
      onKeyDown={(e) => {
        if (e.key !== "Escape" && e.key !== "Tab") e.stopPropagation();
      }}
    >
      <div className="talk-now">
        <button
          type="button"
          title={"Ask about " + name + "'s schedule"}
          onClick={() => ask("Your schedule")}
        >
          <Weather size={16} aria-label={rain ? "Raining" : "Dry"} />
          <time>{clockLabel(hour)}</time>
          <span>
            {action && action !== "Around the harbor" ? action : plan.action}
            <small>{plan.next}</small>
          </span>
        </button>
        <button
          type="button"
          title={"Friendship with " + name + ": " + level + "/10"}
          aria-label={
            relationship(level) +
            ", friendship " +
            level +
            " out of 10. View requests and invitations"
          }
          onClick={() => ask("Our friendship")}
        >
          <Heart size={15} fill={level >= 5 ? "currentColor" : "none"} aria-hidden />
          {relationship(level)}
        </button>
      </div>
      <div
        ref={log}
        role="log"
        tabIndex={0}
        aria-label={"Conversation with " + name}
        aria-relevant="additions"
        className="talk-log"
      >
        {turns.length < 20 && response(intro)}
        {turns.map(({ question, reply, id }) => (
          <div key={id} className="talk-pair">
            <div className="talk-question">
              <span className="sr-only">You: </span>
              {question}
            </div>
            {response(reply)}
          </div>
        ))}
      </div>
      <div className="talk-options" role="group" aria-label="Quick replies">
        {latest.prompts.map((prompt, i) => (
          <button key={i} type="button" onClick={() => ask(prompt)}>
            {prompt}
          </button>
        ))}
      </div>
      <form
        className="talk-compose"
        onSubmit={(event) => {
          event.preventDefault();
          ask(draft);
          write("");
          field.current?.focus({ preventScroll: true });
        }}
      >
        <input
          ref={field}
          aria-label={"Message " + name}
          placeholder={"Message " + name + "..."}
          autoComplete="off"
          enterKeyHint="send"
          maxLength={240}
          value={draft}
          onChange={(event) => write(event.target.value)}
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          title="Send message"
          aria-label="Send message"
        >
          <Send size={19} aria-hidden />
        </button>
      </form>
      <div className="talk-foot">
        {confirm ? (
          <>
            <span>Clear chat? Friendship, rewards and shared endings stay.</span>
            <button type="button" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button type="button" onClick={reset}>
              Forget
            </button>
          </>
        ) : (
          <>
            <span role="status">
              {local ? "Offline dialogue · No live AI" : "Offline script · Storage unavailable"}
            </span>
            {memory && (
              <button
                type="button"
                title={"Forget chat with " + name}
                aria-label={"Forget chat with " + name}
                onClick={() => setConfirm(true)}
              >
                <Eraser size={16} aria-hidden /> Clear
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
