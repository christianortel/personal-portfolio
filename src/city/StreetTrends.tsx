import { useState } from "react";
import { cellInfo, grid, heat, outlook } from "./analysis";
import type { Sample } from "./control";
import { boundary, district, lanesX, lanesZ, stops } from "./district";

const colors = ["#183b49", "#22706f", "#41ae96", "#9fd897", "#ffdb77", "#ff9860"];
const cells = Array.from({ length: grid.rows * grid.columns }, (_, i) => cellInfo(i));
const width = boundary.x * 2,
  height = boundary.z * 2;

function Density({ rows }: { rows: Sample[] }) {
  const [people, select] = useState(false);
  const [pinned, pin] = useState<number>();
  const counts = heat(rows, people);
  const peak = Math.max(...counts);
  const total = counts.reduce((a, b) => a + b, 0);
  const index = pinned ?? counts.indexOf(peak);
  const cell = cells[index];
  const layer = people ? "Residents" : "Vehicles";
  const sorted = counts
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => n)
    .sort((a, b) => b.n - a.n);
  return (
    <div>
      <h3>Street density</h3>
      <div className="switches" role="group" aria-label="Density layer">
        {["Vehicles", "Residents"].map((label, i) => (
          <button
            key={label}
            aria-pressed={label === layer}
            onClick={() => {
              select(!!i);
              pin(undefined);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <svg
        className="insight-map"
        viewBox={`-38 -46 ${width + 12} ${height + 8}`}
        role="img"
        aria-label={`${layer} · north up. ${cell.code} near ${cell.name}: ${counts[index]} of ${total} observations.`}
      >
        {cells.map(({ x, z, code }, i) => (
          <g key={code}>
            <rect
              x={x - 3.9}
              y={z - 3.9}
              width="7.8"
              height="7.8"
              rx=".55"
              fill={colors[counts[i] ? Math.ceil((counts[i] * 5) / peak) : 0]}
            >
              <title>{code + " · " + counts[i] + " observations"}</title>
            </rect>
            {i < grid.columns && (
              <text x={x} y="-41.5">
                {code[0]}
              </text>
            )}
            {i % grid.columns === 0 && (
              <text x="-35" y={z + 1}>
                {1 + i / grid.columns}
              </text>
            )}
          </g>
        ))}
        <g fill="none" stroke="#0d2534" strokeWidth="1.9">
          {lanesX.map((x) => (
            <path key={x} d={`M${x} -40V40`} />
          ))}
          {lanesZ.map((z) => (
            <path key={z} d={`M-32 ${z}H32`} />
          ))}
        </g>
        <g stroke="#e3f0eb" strokeWidth=".32" strokeDasharray="1.2 1.2">
          {lanesX.map((x) => (
            <path key={x} d={`M${x} -40V40`} />
          ))}
          {lanesZ.map((z) => (
            <path key={z} d={`M-32 ${z}H32`} />
          ))}
        </g>
        {stops.map((s) => (
          <rect
            key={s.id}
            x={s.x - 2}
            y={s.z - 1.6}
            width="4"
            height="3.2"
            rx=".5"
            fill="#e7f2ef"
            stroke="#0c2536"
            strokeWidth=".5"
          >
            <title>{"sign" in s ? s.sign : s.name}</title>
          </rect>
        ))}
        <g className="map-labels">
          <text x="0" y="-34">
            City Hall
          </text>
          <text x="0" y="5">
            Harbor Square
          </text>
          <text x="0" y="34">
            South Quay
          </text>
        </g>
        <rect
          x={cell.x - 3.75}
          y={cell.z - 3.75}
          width="7.5"
          height="7.5"
          rx=".8"
          fill="none"
          stroke="white"
          strokeWidth=".8"
        />
      </svg>
      <div className="map-scale">
        0{" "}
        {colors.map((c) => (
          <i key={c} style={{ background: c }} />
        ))}{" "}
        {peak} max
      </div>
      <label className="lab-line">
        Block
        <select
          aria-label="Inspect block"
          value={pinned ?? ""}
          onChange={(e) => pin(e.target.value ? Number(e.target.value) : undefined)}
        >
          <option value="">Highest density</option>
          {cells.map((c, i) => (
            <option key={c.code} value={i}>
              {c.code} · {c.name}
            </option>
          ))}
        </select>
      </label>
      <p>
        <strong>
          {cell.code} · {district(cell.x, cell.z)}
        </strong>{" "}
        near {cell.name}
        <br />
        {counts[index]} observations · {total ? ((counts[index] * 100) / total).toFixed(1) : 0}% of
        all {layer.toLowerCase()} observations
      </p>
      <small>
        Top blocks:{" "}
        {sorted
          .slice(0, 3)
          .map(({ n, i }) => cells[i].code + " (" + n + ")")
          .join(" · ") || "None"}
      </small>
    </div>
  );
}

function Signal({ rows, metric }: { rows: Sample[]; metric: "waiting" | "averageKmh" }) {
  const { values, estimate } = outlook(rows, metric);
  const queue = metric === "waiting";
  const latest = values.at(-1)!;
  const unit = queue ? "vehicles" : "km/h";
  const scale = Math.max(...values, 1);
  const y = (v: number) => 60 - (50 * v) / scale;
  const x = (i: number) => 5 + (245 * i) / Math.max(values.length - 1, 1);
  const adverse = estimate && (queue ? latest > estimate.normal : latest < estimate.normal);
  return (
    <section className="insight-signal">
      <h4>{queue ? "Stopped vehicles" : "Fleet speed"}</h4>
      <div className="signal-values">
        <span>
          Now <b>{latest.toFixed(queue ? 0 : 1)}</b>
        </span>
        <span>
          Next <b>{estimate ? estimate.next.toFixed(queue ? 0 : 1) : "…"}</b>
        </span>
        <span>{unit}</span>
      </div>
      <svg
        viewBox="0 0 300 70"
        className="lab-plot"
        role="img"
        aria-label={`${values.length} readings, range ${Math.min(...values).toFixed(1)} to ${Math.max(...values).toFixed(1)} ${unit}`}
      >
        <path d="M5 60H295" stroke="#a6b9b4" />
        {estimate && (
          <path d={`M5 ${y(estimate.normal)}H250`} stroke="#69817a" strokeDasharray="2 3" />
        )}
        <polyline
          points={values.map((v, i) => x(i) + "," + y(v)).join(" ")}
          fill="none"
          stroke="#08736b"
          strokeWidth="2.4"
        />
        <circle cx={x(values.length - 1)} cy={y(latest)} r="3" fill="#07544e" />
        {estimate && (
          <g stroke="#ad431d" fill="#ad431d">
            <path
              d={`M250 ${y(latest)} L292 ${y(estimate.next)}`}
              strokeDasharray="4 3"
              strokeWidth="2"
            />
            <circle cx="292" cy={y(estimate.next)} r="3" />
          </g>
        )}
      </svg>
      {estimate ? (
        <>
          <small>
            Median {estimate.normal.toFixed(1)} · Mean forecast error {estimate.error.toFixed(1)}{" "}
            {unit}
          </small>
          {estimate.anomaly ? (
            <p className="signal-alert">
              <b>{latest > estimate.normal ? "Spike" : "Drop"} vs recent median.</b>{" "}
              {adverse ? "Compare signal priority in the lab." : "Check whether the change holds."}
            </p>
          ) : (
            <small>Within recent variation · {values.length} readings</small>
          )}
        </>
      ) : (
        <small>Collecting comparable readings · {values.length}/13</small>
      )}
    </section>
  );
}

export function StreetTrends({ rows }: { rows: Sample[] }) {
  const shops = rows.at(-1)!.shops;
  return (
    <section className="insight-columns">
      <Density rows={rows} />
      <div>
        <h3>Next sample forecast</h3>
        <Signal rows={rows} metric="waiting" />
        <Signal rows={rows} metric="averageKmh" />
        <details className="insight-notes">
          <summary>Forecast method</summary>
          <p>
            Next reading: median of seven samples. Error averages absolute misses on earlier
            one-step forecasts. A spike or drop exceeds three scaled median absolute deviations from
            up to 24 prior readings, with a minimum change of 2 vehicles or 3 km/h.
          </p>
        </details>
        <h3>Storefronts · simulated</h3>
        <p>
          Tallownaise: {shops.sold} jars sold · {shops.jars} on hand · {shops.missed} unfilled ·{" "}
          {shops.restocks} supply runs.
        </p>
        {shops.jars < 3 && (
          <p className="signal-alert">
            Low stock · fewer than three jars left. Check the next supply run.
          </p>
        )}
        <p>
          Social Club: {shops.tickets} tickets · Arcade: {shops.arcade} games.
        </p>
      </div>
    </section>
  );
}
