import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronDown,
  CookingPot,
  Network,
  Plus,
  Truck,
} from "lucide-react";
import type { Demo } from "./control";
import {
  citations,
  dispatchPlan,
  freight,
  krakenItems,
  lunchForecasts,
  lunchShift,
  references,
  sourceSheets,
  ticketsPerCook,
  traceCitation,
} from "./fieldLogic";
import "./businessLab.css";

const labs = {
  wiki: {
    brand: "Peptipedia",
    title: "Molecular source graph",
    icon: Network,
    decision:
      "I kept the source beside each claim. Following a reference lets readers check what the study actually measured before relying on a summary.",
  },
  ventures: {
    brand: "Digital Restaurant",
    title: "Griddlewild lunch rush",
    icon: CookingPot,
    decision:
      "An hourly total hides the lunch rush. I split the shift into 15-minute intervals so you can see when orders start piling up, even if the team clears them by 1 pm.",
  },
  projects: {
    brand: "Kraken",
    title: "Studio shipment planner",
    icon: Truck,
    decision:
      "I show the first available delivery date alongside freight cost. A split shipment gets part of the order there sooner, but adds another fee.",
  },
};

interface Props {
  id: keyof typeof labs;
  launch: (id: Demo) => void;
}

export function BusinessLab({ id, launch }: Props) {
  const { brand, title, icon: Icon } = labs[id];
  return (
    <details className="business-lab" data-brand={id} key={id}>
      <summary>
        <Icon size={22} aria-hidden="true" />
        <span>
          <span className="biz-meta">{brand} &middot; Simulation</span>
          {title}
        </span>
        <ChevronDown size={18} aria-hidden="true" />
      </summary>
      <div className="biz-body">
        <p>{labs[id].decision}</p>
        <small className="biz-meta">Illustrative data only</small>
        {id === "wiki" ? <SourceGraph /> : id === "ventures" ? <LunchRush /> : <Shipment />}
        {id !== "wiki" && (
          <button
            type="button"
            className="biz-launch"
            onClick={() => launch(id === "ventures" ? "restaurant" : "kraken")}
          >
            {id === "ventures" ? "Open Griddlewild storefront" : "Open Kraken 3D studio"}
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        )}
      </div>
    </details>
  );
}

function SourceGraph() {
  const [edge, select] = useState(citations[0]);
  const { entry, sheet, note } = edge;
  const connected = citations.filter((link) => link.entry === entry || link.sheet === sheet);
  const pick = (node: string) => select(traceCitation(edge, node));
  return (
    <>
      <div className="biz-line biz-meta">
        <span>Molecules</span>
        <span>Source sheets</span>
      </div>
      <div className="biz-graph" role="group" aria-label="Fictional molecular reference graph">
        {references.map((record, index) => (
          <button
            type="button"
            key={record.code}
            style={{ gridRow: index + 1, gridColumn: 1 }}
            aria-pressed={entry === record}
            aria-label={`${record.code}, ${record.shape}, ${record.units} units. Sources: ${citations
              .filter((link) => link.entry === record)
              .map((link) => link.sheet.name)
              .join(", ")}`}
            data-linked={connected.some((link) => link.entry === record)}
            onClick={() => pick(record.code)}
          >
            <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true">
              {Array.from({ length: record.units }, (_, i) => {
                const angle = (i * 2 * Math.PI) / record.units;
                const loop = record.shape === "Loop";
                return (
                  <circle
                    key={i}
                    cx={12 + (loop ? 9 * Math.cos(angle) : 7 * Math.sin(2 * angle))}
                    cy={loop ? 12 + 9 * Math.sin(angle) : 2 + (20 * i) / (record.units - 1)}
                    r="1.55"
                    fill="currentColor"
                  />
                );
              })}
            </svg>
            {record.code}
          </button>
        ))}
        <svg
          className="biz-edges"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[...citations.filter((link) => link !== edge), edge].map((link) => {
            const start = (references.indexOf(link.entry) + 0.5) * 25;
            const end = (sourceSheets.indexOf(link.sheet) + 0.5) * 25;
            return (
              <path
                key={link.entry.code + link.sheet.id}
                d={`M0 ${start} C48 ${start} 52 ${end} 100 ${end}`}
                vectorEffect="non-scaling-stroke"
                fill="none"
                stroke={connected.includes(link) ? "currentColor" : "#c8d4d5"}
                strokeDasharray={link !== edge && connected.includes(link) ? "4 3" : undefined}
                strokeWidth={link === edge ? 3.5 : 1.5}
              />
            );
          })}
        </svg>
        {sourceSheets.map((source, index) => (
          <button
            key={source.id}
            type="button"
            style={{ gridRow: index + 1, gridColumn: 3 }}
            aria-pressed={sheet === source}
            aria-label={source.name + ", records: " + Object.keys(source.notes).join(", ")}
            data-linked={connected.some((link) => link.sheet === source)}
            onClick={() => pick(source.id)}
          >
            {source.name}
          </button>
        ))}
      </div>
      <div className="biz-result" role="status" aria-atomic="true">
        <b>
          {entry.code} &middot; {entry.shape} &middot; {entry.units} units
        </b>
        <span className="biz-cite">
          <BookOpen size={15} aria-hidden="true" />
          {sheet.id} / {sheet.name}
        </span>
        <span>{note}</span>
        <span>
          Also indexed:{" "}
          {Object.keys(sheet.notes)
            .filter((code) => code !== entry.code)
            .join(", ")}
        </span>
      </div>
      <span className="biz-meta">Fictional records and diagrams. No medical guidance.</span>
    </>
  );
}

function Options({
  label,
  values,
  selected,
  choose,
}: {
  label: string;
  values: string[];
  selected: number;
  choose: (index: number) => void;
}) {
  return (
    <div className="biz-options" role="group" aria-label={label}>
      {values.map((value, index) => (
        <button
          type="button"
          key={value}
          aria-pressed={selected === index}
          onClick={() => choose(index)}
        >
          {value}
        </button>
      ))}
    </div>
  );
}

function LunchRush() {
  const [scenario, setScenario] = useState(1);
  const [staff, setStaff] = useState(2);
  const demand = lunchForecasts[scenario].orders;
  const shift = lunchShift(demand, staff);
  const cooks = [1, 2, 3, 4, 5];
  const needed = cooks.find((count) => lunchShift(demand, count).waiting === 0);
  const max = Math.max(...demand, shift.capacity);
  return (
    <>
      <b>Lunch forecast &middot; Noon to 1 pm</b>
      <Options
        label="Lunch demand"
        values={lunchForecasts.map((f) => f.name)}
        selected={scenario}
        choose={setScenario}
      />
      <div className="biz-line">
        <b>Cooks</b>
        <span className="biz-meta">{ticketsPerCook} tickets per cook / 15 min</span>
      </div>
      <Options
        label="Cooks"
        values={cooks.map(String)}
        selected={staff - 1}
        choose={(i) => setStaff(i + 1)}
      />
      <table className="biz-tickets" aria-label="Orders per quarter hour, including carried queue">
        <thead>
          <tr>
            <th>Start</th>
            <th>New</th>
            <th>Filled</th>
            <th>Queued</th>
          </tr>
        </thead>
        <tbody>
          {shift.slots.map(({ arrivals, filled, waiting }, i) => (
            <tr key={i}>
              <th scope="row">12:{String(i * 15).padStart(2, "0")}</th>
              <td>
                <span className="biz-bar" aria-hidden="true">
                  <span style={{ width: (arrivals * 100) / max + "%" }} />
                </span>
                {arrivals}
              </td>
              <td>{filled}</td>
              <td data-backlog={waiting > 0}>{waiting}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="biz-result" role="status" aria-atomic="true">
        <b>
          {shift.served} of {shift.total} served &middot; {shift.waiting} left at 1 pm
        </b>
        <span>Minimum crew to finish by 1 pm: {needed} cooks.</span>
      </div>
    </>
  );
}

function Shipment() {
  const [selected, setSelected] = useState(["plunge", "sauna"]);
  const [mode, setMode] = useState(0);
  const split = dispatchPlan(selected, true);
  const together = dispatchPlan(selected, false);
  const plan = mode === 1 ? split : together;
  const [early, late] = split.loads;
  return (
    <>
      <div className="biz-line">
        <b>Studio kit</b>
        <span className="biz-meta">Simulated freight</span>
      </div>
      <div className="biz-kit" role="group" aria-label="Products to ship">
        {krakenItems.map(({ id, name, days, crates }) => {
          const active = selected.includes(id);
          const Mark = active ? Check : Plus;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                setSelected(active ? selected.filter((key) => key !== id) : [...selected, id])
              }
            >
              <img
                src={`/showcase/kraken/assets/${id}.webp`}
                alt=""
                loading="lazy"
                width="60"
                height="46"
              />
              <span>
                {name}
                <span className="biz-meta">
                  Day {days} &middot; {crates} {crates === 1 ? "crate" : "crates"}
                </span>
              </span>
              <Mark size={18} aria-hidden="true" />
            </button>
          );
        })}
      </div>
      <Options
        label="Dispatch policy"
        values={["Ship together", "As ready"]}
        selected={mode}
        choose={setMode}
      />
      <span className="biz-meta">
        ${freight.perLoad} per shipment + ${freight.perCrate} per crate
      </span>
      <div className="biz-result" role="status" aria-atomic="true">
        <b>
          ${plan.cost} freight &middot; {plan.loads.length}{" "}
          {plan.loads.length === 1 ? "shipment" : "shipments"}
        </b>
        {plan.loads.map((load) => (
          <span key={load.day}>
            Day {load.day}: {load.items.map((item) => item.name).join(", ")} (${load.cost})
          </span>
        ))}
        {!early ? (
          "No products selected."
        ) : late ? (
          <span>
            Splitting sends the first load {late.day - early.day} days earlier for $
            {split.cost - together.cost} more.
          </span>
        ) : (
          "All selected items are ready together."
        )}
      </div>
    </>
  );
}
