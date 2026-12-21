import { useEffect, useRef, useState } from "react";
import { Download, FlaskConical, Square } from "lucide-react";
import { clockLabel, type Settings } from "./control";
import {
  differences,
  factors,
  labels,
  planFor,
  scenarios,
  type Change,
  type Factors,
  type Plan,
} from "./experimentPlan";
import { runComparison } from "./experimentRunner";
import type { Comparison } from "./experiment";
import { festivalExperiment, policyNames, type FestivalExperiment } from "./festivalExperiment";

const metrics = [
  ["kmh", "Mean km/h"],
  ["mean_queue", "Mean queue"],
  ["peak_queue", "Peak queue"],
  ["visits", "Visits"],
  ["deliveries", "Deliveries"],
  ["sales", "City sales ($)"],
  ["jars", "Jars sold"],
  ["missed", "Unfilled"],
  ["stock", "End stock"],
] as const;

function exportRows(result: Comparison) {
  const [base, test] = result;
  const changed = differences({ ...base, base, test }).join("|");
  const fields = ["hour", "seconds", "event", ...factors, ...metrics.map(([key]) => key)] as const;
  return [
    ["arm", "changed_factors", ...fields].join(","),
    ...result.map((r, i) =>
      [i ? "test" : "base", changed, ...fields.map((key) => r[key])].join(","),
    ),
  ].join("\n");
}

function Results({ result, download }: { result: Comparison; download: (csv: string) => void }) {
  const [a, b] = result;
  const scale = Math.max(1, a.peak_queue, b.peak_queue);
  const delta = b.mean_queue - a.mean_queue;
  return (
    <div className="lab-results">
      <h3>Forecast · Queue by second</h3>
      <small>
        {clockLabel(a.hour)} · {a.seconds}s per arm · up to {scale} vehicles. Sales cover the whole
        simulated city, not live festival orders.
      </small>
      <svg
        className="lab-plot"
        viewBox="0 0 300 92"
        role="img"
        aria-label={`Base peak ${a.peak_queue}, test peak ${b.peak_queue} vehicles. Mean change ${delta.toFixed(2)}.`}
      >
        {[8, 46, 84].map((y) => (
          <path key={y} d={`M5 ${y}H295`} stroke="#d5e1de" />
        ))}
        {result.map(({ queues }, i) => (
          <polyline
            key={i}
            points={queues
              .map((n, j) => `${5 + (j * 290) / (queues.length - 1)},${84 - (76 * n) / scale}`)
              .join(" ")}
            fill="none"
            stroke={i ? "#ad431d" : "#08736b"}
            strokeDasharray={i ? "5 3" : undefined}
            strokeWidth="2"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <div className="lab-key">
        <span>Base · {policyNames[a.policy]}</span>
        <span>Test · {policyNames[b.policy]}</span>
      </div>
      <p role="status">
        {Math.abs(delta) < 0.005
          ? "Mean queue unchanged."
          : `Mean queue ${delta > 0 ? "up" : "down"} ${Math.abs(delta).toFixed(2)} vehicles.`}{" "}
        {b.missed > 0
          ? `${b.missed} jars short. Try smaller orders.`
          : b.closures && delta > 0
            ? "Retest with the roads open."
            : b.sales === 0 && a.sales === 0
              ? "No sales. Try a daytime shift."
              : `Forecast sales: $${b.sales} vs $${a.sales}.`}
      </p>
      <table aria-label="Simulation comparison">
        <thead>
          <tr>
            <th>Metric</th>
            <th>Base</th>
            <th>Test</th>
            <th>Change</th>
          </tr>
        </thead>
        <tbody>
          {metrics.map(([key, label]) => {
            const d = Number((b[key] - a[key]).toFixed(2));
            return (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td>{a[key]}</td>
                <td>{b[key]}</td>
                <td>
                  {d > 0 ? "+" : ""}
                  {d}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <button className="station-row" onClick={() => download(exportRows(result))}>
        <Download size={16} /> Export comparison
      </button>
    </div>
  );
}

const mechanisms = {
  closures: "North and square signals hold incoming traffic. Watch the peak queue.",
  spectators: "Event stops can interrupt trips to shops. Compare completed visits.",
  orderMultiplier: "Units requested per Tallownaise customer. Compare sales with unfilled orders.",
  rain: "Rain slows vehicles and changes walking pace.",
  demand: "Demand changes speed limits and how often residents cross.",
  transit: "Daytime bus service changes vehicle assignments and road speeds.",
  policy: "Signal priority changes green time and movement speeds together.",
};
function FactorInput({
  name,
  arm,
  values,
  update,
}: {
  name: keyof Factors;
  arm: string;
  values: Factors;
  update: (patch: Partial<Factors>) => void;
}) {
  const label = arm + " " + labels[name];
  const value = values[name];
  if (typeof value === "boolean")
    return (
      <label>
        <input
          type="checkbox"
          aria-label={label}
          checked={value}
          onChange={(e) => update({ [name]: e.target.checked })}
        />
        {value ? "On" : "Off"}
      </label>
    );
  if (name === "policy")
    return (
      <select
        aria-label={label}
        value={value}
        onChange={(e) => update({ policy: e.target.value as Factors["policy"] })}
      >
        {Object.entries(policyNames).map(([id, text]) => (
          <option key={id} value={id}>
            {text}
          </option>
        ))}
      </select>
    );
  const demand = name === "demand";
  const options = demand ? Array.from({ length: 10 }, (_, i) => (6 + i) / 10) : [1, 2, 3];
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => update({ [name]: Number(e.target.value) })}
    >
      {options.map((n) => (
        <option key={n} value={n}>
          {demand ? Math.round(n * 100) + "%" : n + "×"}
        </option>
      ))}
    </select>
  );
}

export function PolicyLab({
  settings,
  onCompare,
  assignment = false,
  saved,
  download,
}: {
  settings: Settings;
  onCompare?: (experiment: FestivalExperiment) => void;
  assignment?: boolean;
  saved?: FestivalExperiment;
  download: (csv: string) => void;
}) {
  const [choice, setChoice] = useState<Change>(assignment ? "pedestrian" : "race");
  const [custom, setCustom] = useState<Plan>();
  const [result, setResult] = useState<Comparison>();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);
  const active = useRef<AbortController | null>(null);
  const complete = useRef(onCompare);
  useEffect(() => {
    complete.current = onCompare;
  }, [onCompare]);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  const plan = custom ?? planFor(settings, choice);
  const changed = differences(plan);
  function edit(next?: Plan) {
    setCustom(next);
    setResult(undefined);
    setFailed(false);
  }
  async function run() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    edit(plan);
    setPending(true);
    let comparison: Comparison;
    try {
      comparison = await runComparison(plan, controller.signal);
    } catch {
      if (!controller.signal.aborted) setFailed(true);
      return;
    } finally {
      if (active.current === controller) {
        active.current = null;
        if (!controller.signal.aborted) setPending(false);
      }
    }
    if (!controller.signal.aborted) {
      setResult(comparison);
      const experiment = assignment && festivalExperiment(comparison);
      if (experiment) complete.current?.(experiment);
    }
  }
  return (
    <section className="experiment insight-columns" aria-label="Policy lab">
      <div>
        <h3>Policy lab</h3>
        {assignment && (
          <p>
            Festival · Compare Walking or Traffic against Balanced with double jar orders. Keep all
            other factors the same.
          </p>
        )}
        <fieldset disabled={pending}>
          <label className="lab-line">
            {custom ? "Based on" : "Preset"}
            <select
              aria-label="Scenario"
              value={choice}
              onChange={(e) => {
                setChoice(e.target.value as Change);
                edit();
              }}
            >
              {Object.entries(scenarios).map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          <div className="lab-line">
            <label>
              Clock{" "}
              <input
                aria-label="Fixed experiment hour"
                type="time"
                value={clockLabel(plan.hour)}
                onChange={(e) => {
                  if (e.target.value)
                    edit({ ...plan, hour: e.target.valueAsNumber / 3600000 + 1e-9 });
                }}
              />
            </label>
            <label>
              Run{" "}
              <select
                aria-label="Seconds per arm"
                value={plan.seconds}
                onChange={(e) =>
                  edit({ ...plan, seconds: Number(e.target.value) as Plan["seconds"] })
                }
              >
                {[60, 120, 240].map((n) => (
                  <option key={n} value={n}>
                    {n}s
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="lab-matrix">
            <b>Factor</b>
            <b>Base</b>
            <b>Test</b>
            {factors.map((name) => (
              <div className="lab-factor" key={name} data-changed={changed.includes(name)}>
                <span>{labels[name]}</span>
                {(["base", "test"] as const).map((arm) => (
                  <FactorInput
                    key={arm}
                    name={name}
                    arm={arm}
                    values={plan[arm]}
                    update={(patch) => edit({ ...plan, [arm]: { ...plan[arm], ...patch } })}
                  />
                ))}
              </div>
            ))}
          </div>
          {custom && (
            <button className="station-row" onClick={() => edit()}>
              Reset to preset
            </button>
          )}
        </fieldset>
        <small>
          {changed.length === 0
            ? "Identical controls · repeatability check"
            : changed.length === 1
              ? "Isolated change: " + labels[changed[0]]
              : changed.length + " changes · combined effect only"}
        </small>
        {pending ? (
          <button
            className="dispatch"
            onClick={() => {
              active.current?.abort();
              active.current = null;
              setPending(false);
            }}
          >
            <Square size={15} /> Cancel comparison
          </button>
        ) : (
          <button className="dispatch" onClick={run}>
            <FlaskConical size={17} />
            Run comparison
          </button>
        )}
        {pending && <small role="status">Simulating both arms…</small>}
        {failed && <p role="alert">Comparison failed. Try a shorter run.</p>}
      </div>
      <div>
        {result ? (
          <>
            {assignment && (
              <p role="status">
                {saved?.result === result
                  ? "Saved to the festival report. Choose a live signal plan there."
                  : "Lab only. The festival report has not changed."}
              </p>
            )}
            <Results result={result} download={download} />
          </>
        ) : (
          <div className="lab-review">
            <h3>{changed.length ? "Under test" : "Repeatability"}</h3>
            {changed.map((key) => (
              <p key={key}>
                <strong>{labels[key]}</strong> · {mechanisms[key]}
              </p>
            ))}
            {!changed.length && (
              <p>Both runs have the same settings. All differences should be zero.</p>
            )}
            <small>
              {clockLabel(plan.hour)} · {plan.seconds} seconds each · 1× speed
            </small>
          </div>
        )}
        {saved && saved.result !== result && (
          <details className="insight-notes">
            <summary>
              Saved festival forecast · {saved.changed.map((key) => labels[key]).join(", ")}
            </summary>
            <Results result={saved.result} download={download} />
          </details>
        )}
        <details className="insight-notes">
          <summary>Experiment design</summary>
          <p>
            Two fresh cities, identical starting positions and stock. Fixed clock, no player fleet,
            100 ms steps. Speed and stopped vehicles sampled each second, including stationary cars.
          </p>
          <p>
            Jar order is units per customer. Closures, spectators and orders act independently. One
            deterministic pair measures this scenario only.
          </p>
        </details>
      </div>
    </section>
  );
}
