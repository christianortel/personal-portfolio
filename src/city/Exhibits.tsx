import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  CircleCheck,
  Database,
  Diamond,
  FileCheck2,
  MapPinned,
  PackageOpen,
  Play,
  RadioTower,
  RotateCcw,
  Trophy,
  Undo2,
} from "lucide-react";
import type { Brand, PlaceId } from "./district";
import {
  canTrace,
  cartons,
  certificates,
  compatible,
  exhibitIds,
  glossary,
  letters,
  lots,
  orders,
  packed,
  queryCases,
  scanned,
  sensorLimit,
  sites,
  type ExhibitId,
  type Query,
} from "./exhibitLogic";
import "./exhibits.css";

type Props = {
  expanded?: boolean;
  id: PlaceId | Brand;
  done: boolean;
  onSolve: () => void;
};
type RoundProps = Pick<Props, "done" | "onSolve"> & { reset: () => void };

const games = {
  projects: { name: "Sensor grid", icon: MapPinned, Board: SensorMap },
  work: { name: "SQL desk", icon: Database, Board: QueryDesk },
  ventures: { name: "Jar dispatch", icon: PackageOpen, Board: Dispatch },
  labs: { name: "Lot detective", icon: FileCheck2, Board: Documents },
  wiki: { name: "Word trails", icon: BookOpen, Board: WordTrails },
};

export function Exhibit({ id, done, onSolve, expanded }: Props) {
  const match = exhibitIds.find((key) => key === id);
  return match ? (
    <Challenge key={match} id={match} done={done} onSolve={onSolve} expanded={expanded} />
  ) : null;
}

function Challenge({ id, done, onSolve, expanded = false }: Props & { id: ExhibitId }) {
  const { name, icon: Icon, Board } = games[id];
  const [open, setOpen] = useState(expanded);
  const [round, setRound] = useState(0);
  const panel = useId();
  return (
    <section className="exhibit" data-game={id} aria-label={name}>
      <button
        type="button"
        className="ex-toggle"
        aria-controls={panel}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="ex-sign">
          <Icon size={20} />
        </span>
        <span>{name}</span>
        <span className="ex-play">
          {open ? (
            "Demo data"
          ) : done ? (
            <>
              <CircleCheck size={16} /> Solved
            </>
          ) : (
            <>
              <Play size={13} fill="currentColor" /> Play
            </>
          )}
        </span>
        <ChevronDown size={17} />
      </button>
      <div id={panel} hidden={!open}>
        <Board key={round} done={done} onSolve={onSolve} reset={() => setRound(round + 1)} />
      </div>
    </section>
  );
}

function Round({
  done,
  onSolve,
  reset,
  goal,
  count,
  total,
  unit,
  children,
}: RoundProps & {
  goal: string;
  count: number;
  total: number;
  unit: string;
  children: ReactNode;
}) {
  const won = count === total;
  const sent = useRef(false);
  useEffect(() => {
    if (won && !done && !sent.current) {
      sent.current = true;
      onSolve();
    }
  }, [won, done, onSolve]);
  return (
    <div className="ex-round">
      <p>{goal}</p>
      <fieldset disabled={won} aria-label={goal}>
        {children}
      </fieldset>
      <div className="ex-status" data-won={won}>
        <span role="status">
          {won && (
            <>
              <Trophy size={17} /> Solved! ·{" "}
            </>
          )}
          {count}/{total} {unit}
        </span>
        <div className="ex-meter">
          <div style={{ width: (count / total) * 100 + "%" }} />
        </div>
        <button type="button" onClick={reset} aria-label="Reset challenge" title="Reset challenge">
          <RotateCcw size={16} />
        </button>
      </div>
    </div>
  );
}

function SensorMap(props: RoundProps) {
  const [sensors, setSensors] = useState<number[]>([]);
  const covered = sites.filter((i) => scanned(i, sensors));
  const full = sensors.length === sensorLimit;
  return (
    <Round
      {...props}
      goal="Toxinmap: cover every diamond with three sensors. Each scans its tile and four sides."
      count={covered.length}
      total={sites.length}
      unit="sites"
    >
      <div className="ex-map">
        {Array.from({ length: 16 }, (_, i) => {
          const active = sensors.includes(i);
          const site = sites.includes(i);
          const lit = scanned(i, sensors);
          const label = "ABCD"[i % 4] + (Math.floor(i / 4) + 1);
          return (
            <button
              type="button"
              key={i}
              aria-label={[
                label,
                site ? "site" : "tile",
                lit ? "covered" : "uncovered",
                active ? "sensor" : "empty",
              ].join(" ")}
              aria-pressed={active}
              data-lit={lit}
              disabled={full && !active}
              onClick={() => setSensors(active ? sensors.filter((s) => s !== i) : [...sensors, i])}
            >
              {active && <RadioTower size={23} />}
              {site &&
                (lit ? (
                  <CircleCheck className="ex-pin" size={17} />
                ) : (
                  <Diamond size={17} fill="currentColor" />
                ))}
            </button>
          );
        })}
      </div>
      <div className="ex-note">
        <RadioTower size={16} />
        {sensors.length}/{sensorLimit} sensors{" "}
        {full && covered.length < sites.length ? " · Tap one to remove" : ""}
      </div>
    </Round>
  );
}

function QueryDesk(props: RoundProps) {
  const [query, setQuery] = useState<Query>({ state: "closed", comparison: "<", order: "ASC" });
  const rows = queryCases(query);
  const count = [query.state === "open", query.comparison === ">=", query.order === "DESC"].filter(
    Boolean,
  ).length;
  function select(field: keyof Query, label: string, values: readonly string[]) {
    return (
      <select
        aria-label={label}
        value={query[field]}
        onChange={(e) => setQuery({ ...query, [field]: e.target.value })}
      >
        {values.map((value) => (
          <option key={value} value={value}>
            {field === "state" ? "'" + value + "'" : value}
          </option>
        ))}
      </select>
    );
  }
  return (
    <Round
      {...props}
      goal="Find open cases at least 7 days old, oldest first."
      count={count}
      total={3}
      unit="clauses"
    >
      <div className="ex-sql">
        <div>
          <b>SELECT</b> * <b>FROM</b> cases
        </div>
        <div>
          <b>WHERE</b> state = {select("state", "Case status", ["closed", "open"])}
        </div>
        <div>
          <b>AND</b> days {select("comparison", "Compare age with 7 days", ["<", ">", ">="])} 7
        </div>
        <div>
          <b>ORDER BY</b> days {select("order", "Age sort order", ["ASC", "DESC"])}
        </div>
      </div>
      <div className="ex-results" aria-live="polite">
        {rows.map((row) => (
          <div key={row.id}>
            <span>{row.id}</span>
            <span>{row.state}</span>
            <div>
              <div style={{ width: (row.days / 14) * 100 + "%" }} />
            </div>
            <span>{row.days} d</span>
          </div>
        ))}
      </div>
    </Round>
  );
}

function Dispatch(props: RoundProps) {
  const [boxes, setBoxes] = useState(cartons);
  const [picked, setPicked] = useState<number | null>(null);
  const totals = packed(boxes);
  function swap(index: number) {
    if (picked === null) return setPicked(index);
    const next = [...boxes];
    [next[index], next[picked]] = [next[picked], next[index]];
    setBoxes(next);
    setPicked(null);
  }
  return (
    <Round
      {...props}
      goal="Swap two cartons at a time to fill all four Tallownaise orders exactly."
      count={totals.filter((n, i) => n === orders[i]).length}
      total={orders.length}
      unit="orders"
    >
      {orders.map((order, i) => (
        <div className="ex-order" key={order} data-filled={totals[i] === order}>
          <span>{order} jars</span>
          {[2 * i, 2 * i + 1].map((j) => (
            <button
              type="button"
              key={j}
              aria-pressed={picked === j}
              aria-label={boxes[j] + " in carton for " + order + "-jar order"}
              onClick={() => swap(j)}
            >
              <span className="ex-jar" />
              {boxes[j]}
            </button>
          ))}
          <span>
            {totals[i] === order ? <Check size={17} /> : "="} {totals[i]}
          </span>
        </div>
      ))}
    </Round>
  );
}

function Documents(props: RoundProps) {
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState("");
  const [error, setError] = useState(false);
  const links = Object.entries(pairs);
  function connect(code: string) {
    setError(false);
    const linked = links.find(([lot, cert]) => lot === code || cert === code);
    if (linked) {
      const next = { ...pairs };
      delete next[linked[0]];
      setPairs(next);
      setChosen("");
    } else if (!chosen || lots.includes(chosen) === lots.includes(code)) {
      setChosen(chosen === code ? "" : code);
    } else {
      const [lot, cert] = lots.includes(code) ? [code, chosen] : [chosen, code];
      if (!compatible(lot, cert)) return setError(true);
      setPairs({ ...pairs, [lot]: cert });
      setChosen("");
    }
  }
  function column(codes: string[], name: string) {
    return (
      <div>
        {codes.map((code) => {
          const partner = pairs[code] ?? links.find(([, cert]) => cert === code)?.[0];
          return (
            <button
              type="button"
              key={code}
              aria-label={name + " " + code + (partner ? ", unlink from " + partner : "")}
              aria-pressed={chosen === code}
              data-linked={!!partner}
              onClick={() => connect(code)}
            >
              {code}
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <Round
      {...props}
      goal="Pair each lot with one certificate. A ? hides one character. Use elimination."
      count={links.length}
      total={lots.length}
      unit="pairs"
    >
      <div className="ex-files">
        <span>Lot</span>
        <span>Certificate</span>
        {column(lots, "Lot")}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {links.map(([lot, cert]) => {
            const a = lots.indexOf(lot) * 20 + 10;
            const b = certificates.indexOf(cert) * 20 + 10;
            return <path key={lot} d={`M0 ${a} C45 ${a} 55 ${b} 100 ${b}`} />;
          })}
        </svg>
        {column(certificates, "Certificate")}
      </div>
      <div className="ex-note" role="status">
        {error
          ? "Codes conflict. Try another."
          : chosen
            ? chosen + " selected"
            : links.length === lots.length
              ? "All codes linked"
              : "Tap a paired code to unlink"}
      </div>
    </Round>
  );
}

function WordTrails(props: RoundProps) {
  const [found, setFound] = useState<number[][]>([]);
  const [path, setPath] = useState<number[]>([]);
  const [hint, setHint] = useState("");
  const current = glossary[found.length];
  const typed = path.map((i) => letters[i]).join("");
  function trace(i: number) {
    if (!canTrace(path, i)) return setHint("Choose a touching tile.");
    if (!current.word.startsWith(typed + letters[i])) return setHint("Try another letter.");
    setHint("");
    const next = [...path, i];
    if (next.length === current.word.length) {
      setFound([...found, next]);
      setPath([]);
    } else setPath(next);
  }
  return (
    <Round
      {...props}
      goal="Spell each research term on adjoining tiles. Turn corners, but no diagonals."
      count={found.length}
      total={glossary.length}
      unit="terms"
    >
      <div className="ex-clue" role="status">
        {current ? (
          <>
            {current.clue}
            <div>
              {[...current.word].map((c, i) => (
                <span key={i} data-ghost={!typed[i]}>
                  {typed[i] || (i === 0 ? c : "_")}
                </span>
              ))}
              <button
                type="button"
                title="Undo letter"
                aria-label="Undo letter"
                disabled={!path.length}
                onClick={() => {
                  setPath(path.slice(0, -1));
                  setHint("");
                }}
              >
                <Undo2 size={17} />
              </button>
            </div>
          </>
        ) : (
          "Glossary complete"
        )}
      </div>
      <div className="ex-letters">
        {[...letters].map((ch, i) => {
          const group = found.findIndex((p) => p.includes(i));
          return (
            <button
              type="button"
              key={i}
              disabled={group !== -1 || path.includes(i)}
              data-word={group}
              aria-pressed={path.includes(i)}
              data-next={path.length > 0 && canTrace(path, i)}
              onClick={() => trace(i)}
              aria-label={ch + ", row " + (Math.floor(i / 5) + 1) + ", column " + ((i % 5) + 1)}
            >
              {ch}
            </button>
          );
        })}
      </div>
      <div className="ex-note" role="status">
        {hint ||
          glossary
            .slice(0, found.length)
            .map((g) => g.word)
            .join(" · ") ||
          (typed ? "Follow the touching tiles" : "Start on D")}
      </div>
    </Round>
  );
}
