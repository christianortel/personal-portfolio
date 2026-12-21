import { useEffect, useRef, useState, type ReactNode } from "react";
import { activityFrames } from "./activityGraphics";
import {
  Atom,
  ChevronDown,
  CircleCheck,
  Factory,
  Flag,
  MapPinned,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
} from "lucide-react";
import {
  batchSize,
  capacity,
  changeAt,
  largestRise,
  ledger,
  lookup,
  orders,
  production,
  references,
  reserve,
  reviewPair,
  stations,
  type Layer,
} from "./fieldLogic";
import "./fieldLab.css";

const cases = {
  work: { title: "Payment review", icon: ShieldCheck, Board: Payments },
  wiki: { title: "Peptipedia", icon: Atom, Board: Library },
  ventures: { title: "Tallownaise", icon: Factory, Board: Planner },
  projects: { title: "ToxinMap", icon: MapPinned, Board: Atlas },
};
type Props = { id: "work" | "wiki" | "ventures" | "projects"; onComplete: () => void };
type BoardProps = { open: boolean; onComplete: () => void; reset: () => void };

export function FieldLab(props: Props) {
  return <CaseFile key={props.id} {...props} />;
}

function CaseFile({ id, onComplete }: Props) {
  const { title, icon: Icon, Board } = cases[id];
  const [open, setOpen] = useState<boolean | null>(null);
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  return (
    <details className="field-lab" data-lab={id} onToggle={(e) => setOpen(e.currentTarget.open)}>
      <summary>
        <span className="fl-icon">
          <Icon size={21} />
        </span>
        <span>{title}</span>
        <span className="fl-tag">
          {done ? (
            <>
              <CircleCheck size={15} />
              Solved
            </>
          ) : (
            "Field lab"
          )}
        </span>
        <ChevronDown size={16} />
      </summary>
      {open !== null && (
        <Board
          key={round}
          open={open}
          reset={() => setRound((n) => n + 1)}
          onComplete={() => {
            if (!done) {
              setDone(true);
              onComplete();
            }
          }}
        />
      )}
    </details>
  );
}

function Task({
  goal,
  action,
  feedback,
  success,
  onComplete,
  reset,
  children,
  disabled,
}: BoardProps & {
  goal: string;
  action: string;
  feedback: string | null;
  success: string;
  disabled?: boolean;
  children: ReactNode;
}) {
  const [error, setError] = useState("");
  const [solved, setSolved] = useState(false);
  const won = solved && feedback === null;
  return (
    <div className="fl-body">
      <p>
        <b>Fictional data</b> {goal}
      </p>
      <div className="fl-board" onClick={() => setError("")} onChange={() => setError("")}>
        {children}
      </div>
      <div className="fl-actions">
        <button
          type="button"
          className="fl-send"
          disabled={disabled || won}
          onClick={() => {
            if (feedback) return setError(feedback);
            setSolved(true);
            onComplete();
          }}
        >
          {won ? (
            <>
              <CircleCheck size={17} />
              Case solved
            </>
          ) : (
            action
          )}
        </button>
        <button type="button" title="Reset case" aria-label="Reset case" onClick={reset}>
          <RotateCcw size={17} />
        </button>
      </div>
      <div role="status" data-won={won}>
        {won ? success : error}
      </div>
    </div>
  );
}

function Payments(props: BoardProps) {
  const [selected, pick] = useState<number[]>([]);
  const total = selected.reduce((sum, i) => sum + ledger[i].amount, 0);
  return (
    <Task
      {...props}
      goal="Flag two posted charges to the same payee for the same amount within five minutes."
      action="Review pair"
      disabled={selected.length !== 2}
      feedback={reviewPair(selected)}
      success="Harbor Print posted twice in five minutes. Flag $360 for review, not confirmed fraud."
    >
      <div className="fl-line">
        <span>Card 0271</span>
        <b>
          {selected.length}/2 flagged &middot; ${total}
        </b>
      </div>
      <div className="fl-ledger">
        {ledger.map(({ minute, payee, amount, status }, i) => {
          const active = selected.includes(i);
          return (
            <button
              key={minute}
              type="button"
              aria-pressed={active}
              onClick={() =>
                pick(active ? selected.filter((x) => x !== i) : [...selected.slice(-1), i])
              }
            >
              <span>09:{String(minute).padStart(2, "0")}</span>
              <span>
                {payee}
                <span data-declined={status === "Declined"}>{status}</span>
              </span>
              <span className="fl-bar" aria-hidden="true">
                <i style={{ width: (amount / 360) * 100 + "%" }} />
              </span>
              <b>${amount}</b>
              <Flag size={15} fill={active ? "currentColor" : "none"} />
            </button>
          );
        })}
      </div>
    </Task>
  );
}

function Library(props: BoardProps) {
  const [query, search] = useState("");
  const [chosen, choose] = useState(references[0]);
  const hits = lookup(query);
  const entry = hits.includes(chosen) ? chosen : hits[0];
  return (
    <Task
      {...props}
      goal="Find and pin the 12-unit loop in the Peptipedia reference index."
      action="Pin reference"
      disabled={!entry}
      feedback={
        entry?.shape !== "Loop"
          ? "Look for a closed loop, not a helix."
          : entry.units !== 12
            ? "The loop needs twelve units."
            : null
      }
      success="NV-12 matched both the shape and the unit count."
    >
      <label className="fl-search">
        <Search size={17} />
        <input
          type="search"
          aria-label="Search references"
          placeholder="Code, shape or unit count"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      </label>
      <div className="fl-options">
        {hits.map((hit) => (
          <button
            type="button"
            key={hit.code}
            aria-pressed={hit === entry}
            onClick={() => choose(hit)}
          >
            {hit.code}
          </button>
        ))}
      </div>
      {entry ? (
        <>
          <div className="fl-line">
            <b>
              {entry.code} &middot; {entry.shape}
            </b>
            <span>{entry.units} units</span>
          </div>
          {props.open && <Molecule entry={entry} />}
        </>
      ) : (
        <div role="note">No matching records. Try &ldquo;loop&rdquo;.</div>
      )}
    </Task>
  );
}

function Molecule({ entry }: { entry: (typeof references)[number] }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [failed, setFailed] = useState(false);
  const spin = useRef(playing);
  const refresh = useRef<() => void>(() => {});
  useEffect(() => {
    spin.current = playing;
    refresh.current();
  }, [playing]);
  useEffect(() => {
    const surface = canvas.current!;
    let disposed = false;
    let release: () => void;
    import("three")
      .then((T) => {
        if (disposed) return;
        const renderer = new T.WebGLRenderer({ canvas: surface, alpha: true, antialias: true });
        const scene = new T.Scene();
        const camera = new T.OrthographicCamera(-4, 4, 2, -2, 0.1, 30);
        camera.position.z = 10;
        const light = new T.DirectionalLight(0xffffff, 2.7);
        light.position.set(-3, 6, 4);
        const group = new T.Group();
        scene.add(group, light, new T.HemisphereLight(0xeaffff, 0x567cae, 1.7));
        const sphere = new T.SphereGeometry(0.235, 18, 12);
        const bond = new T.CylinderGeometry(0.06, 0.06, 1, 8);
        const loop = entry.shape === "Loop";
        // Two draw calls, independent of chain length.
        const material = new T.MeshPhongMaterial({ shininess: 65 });
        const atoms = new T.InstancedMesh(sphere, material, entry.units * 2);
        const links = new T.InstancedMesh(bond, material, entry.units * 2 - (loop ? 0 : 1));
        group.add(atoms, links);
        const link = new T.Object3D();
        let index = 0;
        function connect(a: InstanceType<typeof T.Vector3>, b: InstanceType<typeof T.Vector3>) {
          link.position.lerpVectors(a, b, 0.5);
          link.scale.y = a.distanceTo(b);
          link.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize());
          link.updateMatrix();
          links.setMatrixAt(index, link.matrix);
          links.setColorAt(index++, new T.Color(0x78a9be));
        }
        // Stylized backbone and side nodes, not experimental coordinates.
        const points = Array.from({ length: entry.units }, (_, i) => {
          const angle = loop ? (2 * Math.PI * i) / entry.units : i * 1.23;
          const p = loop
            ? new T.Vector3(
                1.75 * Math.cos(angle),
                1.32 * Math.sin(angle),
                0.42 * Math.cos(3 * angle),
              )
            : new T.Vector3(
                5 * (i / (entry.units - 1) - 0.5),
                0.78 * Math.cos(angle),
                0.78 * Math.sin(angle),
              );
          atoms.setMatrixAt(i, new T.Matrix4().setPosition(p));
          atoms.setColorAt(i, new T.Color(i % 3 === 0 ? 0xffbc54 : 0x37e3c3));
          const side = p
            .clone()
            .addScaledVector(new T.Vector3(loop ? p.x : 0, p.y, p.z).normalize(), 0.55);
          atoms.setMatrixAt(
            i + entry.units,
            new T.Matrix4().makeScale(0.65, 0.65, 0.65).setPosition(side),
          );
          atoms.setColorAt(i + entry.units, new T.Color(0xe3f5ff));
          connect(p, side);
          return p;
        });
        points.forEach((p, i) => {
          if (i || loop) connect(points[(i + points.length - 1) % points.length], p);
        });
        group.rotation.z = 0.19;
        const frames = activityFrames(surface, {
          redraw: () => renderer.render(scene, camera),
          tick: (_, dt) => {
            group.rotation.x += Math.min(dt, 0.1) * 0.7;
            renderer.render(scene, camera);
          },
          resize: (w, h, scale) => {
            renderer.setPixelRatio(scale);
            renderer.setSize(w, h, false);
            camera.top = Math.max(2.35, (3.1 * h) / w);
            camera.bottom = -camera.top;
            camera.right = (camera.top * w) / h;
            camera.left = -camera.right;
            camera.updateProjectionMatrix();
          },
        });
        refresh.current = () => frames.setMode(spin.current ? "preview" : "still");
        refresh.current();
        release = () => {
          frames.dispose();
          refresh.current = () => {};
          sphere.dispose();
          bond.dispose();
          atoms.dispose();
          links.dispose();
          material.dispose();
          renderer.dispose();
        };
      })
      .catch(() => {
        if (!disposed) setFailed(true);
      });
    return () => {
      disposed = true;
      release?.();
    };
  }, [entry]);
  return (
    <div className="fl-model">
      <canvas
        ref={canvas}
        aria-label={entry.shape + " illustration, " + entry.units + " units"}
        role="img"
      />
      <span>{failed ? "3D unavailable" : "Illustrative model"}</span>
      {!failed && (
        <button
          type="button"
          title={playing ? "Pause rotation" : "Rotate model"}
          aria-label={playing ? "Pause rotation" : "Rotate model"}
          onClick={() => setPlaying(!playing)}
        >
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
      )}
    </div>
  );
}

function Planner(props: BoardProps) {
  const [runs, plan] = useState([1, 1, 1]);
  const { closing, error } = production(runs);
  return (
    <Task
      {...props}
      goal={`Start and finish with ${reserve} jars. Fill every order and store at most ${capacity} jars overnight.`}
      action="Check production"
      feedback={error}
      success="Five batches covered all 60 jars ordered and restored the six-jar reserve."
    >
      <div className="fl-line">
        <b>{batchSize} jars / batch</b>
        <span>{runs.reduce((a, b) => a + b, 0) * batchSize} jars made</span>
      </div>
      {orders.map((order, i) => {
        const stock = closing[i];
        const bad = stock < 0 || stock > capacity;
        return (
          <div className="fl-day" key={i} data-bad={bad}>
            <b>
              Day {i + 1}
              <span>{order} due</span>
            </b>
            <div className="fl-step">
              {[-1, 1].map((delta) => (
                <button
                  type="button"
                  key={delta}
                  aria-label={(delta < 0 ? "Remove" : "Add") + " batch day " + (i + 1)}
                  disabled={runs[i] + delta < 0 || runs[i] + delta > 3}
                  onClick={() => plan(runs.map((v, j) => (i === j ? v + delta : v)))}
                >
                  {delta === 1 ? <Plus size={16} /> : <Minus size={16} />}
                </button>
              ))}
              <b>{runs[i]}</b>
            </div>
            <div className="fl-stock">
              <div aria-hidden="true">
                {Array.from({ length: capacity }, (_, j) => (
                  <i key={j} data-full={j < Math.abs(stock)} />
                ))}
              </div>
              {Math.abs(stock)} {stock < 0 ? "short" : "left"}
              {stock > capacity ? " (over)" : ""}
            </div>
          </div>
        );
      })}
      <div className="fl-note" aria-live="polite">
        Day 3 balance: {closing[2]} jars &middot; Target: {reserve}
      </div>
    </Task>
  );
}

function Atlas(props: BoardProps) {
  const [layer, setLayer] = useState<Layer>("Air");
  const [index, select] = useState(0);
  const site = stations[index];
  const delta = changeAt(index, layer);
  return (
    <Task
      {...props}
      goal="Which site had the largest rise in reported water releases from 2023 to 2024?"
      action="Submit site"
      feedback={
        layer !== "Water"
          ? "Compare the water layer."
          : largestRise(layer) !== index
            ? "Compare the change in kg, not the final total."
            : null
      }
      success="Salt Yard rose by 19 kg. North Cut had the highest total but rose by just 4 kg."
    >
      <div className="fl-options">
        {(["Air", "Water"] as const).map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={layer === key}
            onClick={() => setLayer(key)}
          >
            {key}
          </button>
        ))}
      </div>
      <div className="fl-map">
        <svg viewBox="0 0 400 200" preserveAspectRatio="none" aria-hidden="true">
          <path fill="#a4cd92" d="M0 0H185L144 67L67 85L0 62ZM400 0V200H230L312 155L335 83Z" />
          <path
            fill="none"
            stroke="#f8fff0"
            strokeWidth="4"
            d="M-10 133L108 57L170 44L268 104L420 53M55 -12L168 213M322 -20L240 188M-2 98L410 178M16 10L373 72M129 -10L91 210"
          />
          <path
            fill="#69c2da"
            stroke="#3897b1"
            strokeWidth="2"
            d="M183 -5Q190 40 139 85T0 169V205H231Q213 170 277 139T403 113V73Q321 77 259 112T157 144Q115 135 166 85T195 -5Z"
          />
          <path
            fill="none"
            stroke="#fff3a4"
            strokeWidth="6"
            d="M-10 15L113 73L207 82L358 212M291 -5L201 166L35 179"
          />
        </svg>
        {stations.map((s, i) => {
          const diff = changeAt(i, layer);
          return (
            <button
              key={s.name}
              type="button"
              style={{ left: s.x + "%", top: s.y + "%" }}
              aria-label={s.name + ", change " + diff + " kg"}
              aria-pressed={index === i}
              onClick={() => select(i)}
            >
              {diff > 0 ? "+" : ""}
              {diff}
            </button>
          );
        })}
      </div>
      <div className="fl-line" aria-live="polite">
        <b>{site.name}</b>
        <span>
          Change: {delta > 0 ? "+" : ""}
          {delta} kg
        </span>
      </div>
      {site[layer].map((kg, i) => (
        <div key={i} className="fl-year">
          <span>{2023 + i}</span>
          <div className="fl-bar">
            <i style={{ width: kg * 2 + "%" }} />
          </div>
          <b>{kg} kg</b>
        </div>
      ))}
      <div className="fl-note">Reported mass, not exposure.</div>
    </Task>
  );
}
