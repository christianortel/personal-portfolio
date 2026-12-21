import { useState, useEffect } from "react";
import { ArrowRight, Play, Pause, Download, Search, History } from "lucide-react";
import { clockLabel, type Settings, type Sample } from "./control";
import { ask } from "./analysis";
import type { Journey } from "./progress";
import { seconds } from "./racing";
import { PolicyLab } from "./PolicyLab";
import { duringFestival, observingFestival } from "./festival";
import type { FestivalExperiment } from "./festivalExperiment";
import { StreetTrends } from "./StreetTrends";
import { columns, sampleSql } from "./sampleSql";
import "./insights.css";

function downloadCsv(csv: string, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

const examples = {
  "By policy": "SELECT policy, AVG(kmh), AVG(waiting) FROM samples GROUP BY policy",
  "Worst queues":
    "SELECT seconds, event, waiting FROM samples WHERE waiting > 0 ORDER BY waiting DESC LIMIT 5",
  "By event": "SELECT event, SUM(sales), SUM(missed) FROM samples GROUP BY event",
};

function SqlResult({ rows, sql }: { rows: Sample[]; sql: string }) {
  let output;
  try {
    output = sampleSql(rows, sql);
  } catch (e) {
    return <p role="alert">{e instanceof Error ? e.message : "Invalid query."}</p>;
  }
  return (
    <>
      <small>
        {output.matched} matching samples · showing {output.rows.length} of {output.total} rows
      </small>
      {output.rows.length > 0 && (
        <div className="query-scroll" role="region" aria-label="Query results" tabIndex={0}>
          <table>
            <thead>
              <tr>
                {output.headers.map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {output.rows.map((row, i) => (
                <tr key={i}>
                  {row.map((v, j) => (
                    <td key={j}>
                      {v === null
                        ? "NULL"
                        : typeof v === "number"
                          ? Number(v.toFixed(2))
                          : String(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

function Query({ rows, visible }: { rows: Sample[]; visible: boolean }) {
  const [prompt, write] = useState("Compare traffic speed by policy");
  const [question, query] = useState(prompt);
  const [sql, setSql] = useState(examples["By policy"]);
  const [submitted, run] = useState(sql);
  if (!visible) return null;
  return (
    <section className="insight-columns">
      <div>
        <h3>SQL · synthetic samples</h3>
        <div className="switches" role="group" aria-label="Sample queries">
          {Object.entries(examples).map(([label, example]) => (
            <button
              key={label}
              aria-pressed={sql === example}
              onClick={() => {
                setSql(example);
                run(example);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            run(sql);
          }}
        >
          <textarea
            aria-label="SQL query"
            value={sql}
            rows={4}
            spellCheck={false}
            autoCapitalize="off"
            maxLength={320}
            onChange={(e) => setSql(e.target.value)}
          />
          <button className="dispatch">
            <Play size={16} /> Run query
          </button>
        </form>
        {submitted === sql && <SqlResult rows={rows} sql={submitted} />}
        <details className="insight-notes">
          <summary>Samples schema</summary>
          <p>{columns.join(", ")}</p>
          <p>
            Sales, jars, missed, deliveries and visits are gains since the preceding comparable
            sample. NULL marks a gap or change in conditions.
          </p>
          <small>
            SELECT · COUNT, AVG, SUM, MIN, MAX · FROM samples · WHERE with AND · GROUP BY one column
            · ORDER BY one result · LIMIT 1–50
          </small>
        </details>
      </div>
      <div>
        <h3>Quick question</h3>
        <form
          className="project-search"
          onSubmit={(e) => {
            e.preventDefault();
            query(prompt);
          }}
        >
          <input
            value={prompt}
            aria-label="Ask about the simulation"
            maxLength={120}
            onChange={(e) => write(e.target.value)}
          />
          <button aria-label="Run analysis" title="Run analysis">
            <Search size={18} />
          </button>
        </form>
        <p>{ask(rows, question)}</p>
      </div>
    </section>
  );
}

export function Insights({
  samples,
  settings,
  change,
  journey,
  onCompare,
  onReport,
}: {
  journey: Journey;
  samples: Sample[];
  settings: Settings;
  change: (s: Partial<Settings>) => void;
  onCompare?(experiment: FestivalExperiment): void;
  onReport?(): void;
}) {
  const festival = journey.festival;
  const observing = observingFestival(festival);
  const [view, setView] = useState(observing ? "Trends" : "Lab");
  const [snapshot, freeze] = useState<Sample[] | null>(null);
  const [cursor, scrub] = useState(0);
  const [playing, play] = useState(false);
  useEffect(() => {
    if (!snapshot || !playing) return;
    const t = setTimeout(() => {
      if (cursor >= snapshot.length - 1) play(false);
      else scrub(cursor + 1);
    }, 220);
    return () => clearTimeout(t);
  }, [snapshot, playing, cursor]);
  const rows = snapshot ? snapshot.slice(0, cursor + 1) : samples;
  const d = rows.at(-1);
  if (!d) return <p>Sampling street activity...</p>;
  const assignment = duringFestival(festival) && !festival.observation;
  const download = () => {
    const csv = [
      "seconds,hour,policy,rain,event,demand,transit,rate,kmh,waiting,walking,visits,deliveries,simulated_sales,jars_sold,stock,unfilled,restocks,tickets,arcade",
      ...rows.map((r) =>
        [
          (r.stamp - rows[0].stamp) / 1000,
          clockLabel(r.hour),
          r.policy,
          r.rain,
          r.event,
          r.demand,
          r.transit,
          r.rate,
          r.averageKmh.toFixed(2),
          r.waiting,
          r.walkers,
          r.visits,
          r.deliveries,
          r.revenue,
          r.shops.sold,
          r.shops.jars,
          r.shops.missed,
          r.shops.restocks,
          r.shops.tickets,
          r.shops.arcade,
        ].join(","),
      ),
    ].join("\n");
    downloadCsv(csv, "ortel-simulation.csv");
  };
  return (
    <section className="insights city-insights" aria-label="Simulation analytics">
      {journey.finish && (
        <>
          <h3>Race Day · {seconds(journey.finish.ms)}</h3>
          <p>
            {journey.finish.visits} visits · {journey.finish.jars} jars · ${journey.finish.sales}{" "}
            simulated sales during your last ride. {journey.finish.queues} vehicles waiting at the
            finish.
          </p>
        </>
      )}
      <div className="insight-timeline">
        <div className="lab-line">
          <strong>
            {snapshot ? "Replay" : "Live"} · {clockLabel(d.hour)} · {rows.length} samples
          </strong>
          <div>
            <button
              aria-label={snapshot ? "Back to live data" : "Review timeline"}
              title={snapshot ? "Back to live data" : "Review timeline"}
              aria-pressed={!!snapshot}
              onClick={() => {
                play(false);
                freeze(snapshot ? null : samples);
                scrub(samples.length - 1);
              }}
            >
              <History size={18} />
              {snapshot ? "Live" : "Review"}
            </button>
            <button aria-label="Export data" title="Export data" onClick={download}>
              <Download size={18} />
            </button>
          </div>
        </div>
        {snapshot && (
          <>
            <button
              className="station-row"
              disabled={snapshot.length < 2}
              onClick={() => {
                if (cursor === snapshot.length - 1) scrub(0);
                play(!playing);
              }}
            >
              {playing ? <Pause size={16} /> : <Play size={16} />}
              {playing ? "Pause" : "Replay"}
            </button>
            <input
              type="range"
              aria-label="Review sample"
              min={0}
              max={snapshot.length - 1}
              value={cursor}
              onChange={(e) => scrub(+e.target.value)}
            />
            <small>
              {clockLabel(d.hour)} · {d.policy} · {d.averageKmh.toFixed(1)} km/h · {d.walkers}{" "}
              walking · ${d.revenue}
            </small>
          </>
        )}
      </div>
      <div className="switches" role="group" aria-label="Analytics view">
        {["Lab", "Trends", "Query"].map((label) => (
          <button key={label} aria-pressed={view === label} onClick={() => setView(label)}>
            {label}
          </button>
        ))}
      </div>
      <div hidden={view !== "Lab"}>
        <PolicyLab
          assignment={assignment}
          saved={festival.experiment}
          settings={
            assignment
              ? {
                  ...settings,
                  event: "festival",
                  hour: settings.clock ? (samples.at(-1)?.hour ?? settings.hour) : settings.hour,
                }
              : {
                  ...settings,
                  hour: d.hour,
                  rain: d.rain,
                  demand: d.demand,
                  policy: d.policy,
                  transit: d.transit,
                }
          }
          onCompare={onCompare}
          download={(csv) => downloadCsv(csv, "ortel-comparison.csv")}
        />
        {assignment && festival.experiment && onReport && (
          <button className="dispatch" onClick={onReport}>
            Choose signals from saved forecast <ArrowRight size={16} />
          </button>
        )}
      </div>
      {view === "Trends" && <StreetTrends rows={rows} />}
      <Query rows={rows} visible={view === "Query"} />
      <details className="insight-notes">
        <summary>Live city controls</summary>
        <h3>City events</h3>
        {duringFestival(festival) ? (
          <p>Harbor Festival is active until you collect your pennant.</p>
        ) : (
          <div className="switches">
            {(["auto", "market", "festival", "regatta", "none"] as const).map((event) => (
              <button
                key={event}
                aria-pressed={event === settings.event}
                onClick={() => change({ event })}
              >
                {event === "none" ? "Off" : event[0].toUpperCase() + event.slice(1)}
              </button>
            ))}
          </div>
        )}
        <small>
          Live · {samples.at(-1)?.event === "none" ? "No event" : samples.at(-1)?.event}
        </small>
        <div className="switches">
          {([1, 2, 4] as const).map((rate) => (
            <button
              key={rate}
              aria-pressed={settings.rate === rate}
              onClick={() => change({ rate })}
            >
              {rate}× speed
            </button>
          ))}
        </div>
        <h3>Street activity</h3>
        <label className="os-line">
          Transit
          <input
            type="checkbox"
            disabled={observing}
            checked={settings.transit ?? true}
            onChange={(e) => change({ transit: e.target.checked })}
          />
        </label>
        <label className="os-line">
          Demand {Math.round((settings.demand ?? 1) * 100)}%
          <input
            type="range"
            disabled={observing}
            min=".6"
            max="1.5"
            step=".1"
            value={settings.demand ?? 1}
            onChange={(e) => change({ demand: Number(e.target.value) })}
          />
        </label>
      </details>
    </section>
  );
}
