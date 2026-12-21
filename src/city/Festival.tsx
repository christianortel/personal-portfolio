import { useState } from "react";
import { ArrowRight, Bike, ChartNoAxesCombined, Music2 } from "lucide-react";
import type { StationProps } from "./Stations";
import type { Panel } from "./district";
import { closeFestival } from "./progress";
import { clockLabel } from "./control";
import { labels } from "./experimentPlan";
import {
  canClaimFestival,
  choosePolicy,
  festivalSales,
  forecastHistory,
  forecasts,
  meanOrders,
  observationSeconds,
  prize,
  type Festival as FestivalState,
} from "./festival";
import { policyNames, type FestivalExperiment } from "./festivalExperiment";
import "./festival.css";

function Forecast({ experiment }: { experiment: FestivalExperiment }) {
  const [base, test] = experiment.result;
  return (
    <section className="festival-reading">
      <h3>Lab forecast · Two fresh cities</h3>
      <p>
        Changed factors: {experiment.changed.map((key) => labels[key]).join(", ")}. Festival at{" "}
        {clockLabel(base.hour)} · {base.seconds}s each · {Math.round(base.demand * 100)}% demand ·{" "}
        {base.orderMultiplier}× orders · {base.rain ? "rain" : "dry"} · transit{" "}
        {base.transit ? "on" : "off"}.
      </p>
      <table aria-label="Saved festival forecast">
        <thead>
          <tr>
            <th>Forecast</th>
            <th>
              Base
              <br />
              {policyNames[base.policy]}
            </th>
            <th>
              Test
              <br />
              {policyNames[test.policy]}
            </th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">Mean queue</th>
            <td>{base.mean_queue}</td>
            <td>{test.mean_queue}</td>
          </tr>
          <tr>
            <th scope="row">Jars sold</th>
            <td>{base.jars}</td>
            <td>{test.jars}</td>
          </tr>
          <tr>
            <th scope="row">Unfilled</th>
            <td>{base.missed}</td>
            <td>{test.missed}</td>
          </tr>
          <tr>
            <th scope="row">City sales</th>
            <td>${base.sales}</td>
            <td>${test.sales}</td>
          </tr>
        </tbody>
      </table>
      <small>Forecast sales cover all shops. They don’t count toward live festival sales.</small>
    </section>
  );
}

function Observed({ festival: f }: { festival: FestivalState }) {
  if (!f.observation) return null;
  const { before, elapsed } = f.observation;
  const complete = elapsed === observationSeconds;
  const rows = [
    ["Jars sold", before.sold, f.sold],
    ["Unfilled", before.missed, f.missed],
    ["Tickets", before.tickets, f.tickets],
    ["Sales", festivalSales(before), festivalSales(f)],
  ] as const;
  return (
    <section className="festival-reading">
      <h3>Observed · Live city</h3>
      <p>
        Signals: {policyNames[before.policy]} before · {policyNames[f.policy]} chosen
      </p>
      <label>
        {Math.floor(elapsed)} / {observationSeconds} simulated seconds
        <progress value={elapsed} max={observationSeconds} />
      </label>
      <table aria-label="Observed festival totals before and after the decision">
        <thead>
          <tr>
            <th>Totals</th>
            <th>Before</th>
            <th>{complete ? "After" : "Now"}</th>
            <th>Added</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, a, b]) => {
            const unit = label === "Sales" ? "$" : "";
            return (
              <tr key={label}>
                <th scope="row">{label}</th>
                <td>
                  {unit}
                  {a}
                </td>
                <td>
                  {unit}
                  {b}
                </td>
                <td>
                  {unit}
                  {b - a}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <small>
        Festival totals at the decision and {complete ? "one minute later" : "so far"}. Sales
        include $12 jars and $8 tickets. Other events in the city can also affect demand.
      </small>
    </section>
  );
}

export default function Festival({
  phone,
  select,
  configure,
  settings,
}: StationProps & { select: (panel: Panel | null) => void }) {
  const [amount, pick] = useState<number>(4);
  const { festival: f } = phone.progress.journey;
  const stages = ["plan", "deliver", "compare", "review", "done"];
  const step = stages.indexOf(f.stage);
  const done = f.stage === "done";
  const ready = canClaimFestival(f);
  if (phone.event === "race")
    return (
      <button className="dispatch" onClick={() => select("events")}>
        Finish the race first <ArrowRight />
      </button>
    );
  return (
    <section className="harbor-brief">
      <div className="festival-title">
        <Music2 size={22} />
        <strong>Music on College Lane</strong>
        <small>
          {done ? "Festival complete" : "Assignment " + (step + 1) + " / 4"} · Simulated business
        </small>
        <div className="brief-progress">
          {stages.slice(0, 4).map((s, i) => (
            <i key={s} data-lit={i <= step} />
          ))}
        </div>
      </div>
      {step === 0 && (
        <>
          <h3>Sam · Tallownaise</h3>
          <p>
            “Eli’s playing at five. I need enough extra jars for the crowd. Can you send the average
            of the last four shows?”
          </p>
          <div className="orders-graph" aria-label="Previous orders in jars">
            {forecastHistory.map((n, i) => (
              <div key={i}>
                <b>{n}</b>
                <i style={{ height: n * 6 }} />
                <small>Gig {i + 1}</small>
              </div>
            ))}
          </div>
          <div className="switches">
            {forecasts.map((n) => (
              <button key={n} aria-pressed={amount === n} onClick={() => pick(n)}>
                {n} jars
              </button>
            ))}
          </div>
          <button className="dispatch" onClick={() => phone.action("shipment", String(amount))}>
            Reserve shipment <ArrowRight />
          </button>
        </>
      )}
      {step === 1 && (
        <>
          <h3>Jo · Courier desk</h3>
          <p>
            “I’ve set aside {f.shipment} jars. Meet me on College Lane. Hold forward on the bike and
            I’ll guide you through four checkpoints.”
          </p>
          <p>Market stock: {phone.shops?.jars ?? 0} / 24. Overflow stays at the depot.</p>
          <button
            className="dispatch"
            disabled={phone.bike === "loading" || phone.bike === "unavailable"}
            onClick={() => phone.action("deliverFestival")}
          >
            <Bike size={18} />{" "}
            {phone.bike === "loading"
              ? "Loading bike…"
              : phone.bike === "unavailable"
                ? "Bike unavailable"
                : "Ride delivery"}
          </button>
          <button className="station-row" onClick={() => select("jobs")}>
            Use my own vehicle <ArrowRight />
          </button>
        </>
      )}
      {step >= 2 && (
        <>
          {f.observation && <Observed festival={f} />}
          {ready && (
            <button
              className="dispatch"
              onClick={() => {
                phone.update(closeFestival);
                configure({ event: "auto", demand: 1, clock: true, orderMultiplier: undefined });
              }}
            >
              Collect pennant &amp; {prize(f)} coins
            </button>
          )}
          {!done && f.observation && !ready && (
            <button
              className="dispatch"
              onClick={() => {
                configure({ policy: f.policy });
                select("ops");
              }}
            >
              <ChartNoAxesCombined size={18} /> Resume at City Hall
            </button>
          )}
          {done && (
            <>
              <p>
                Festival complete · {prize(f)} coins earned · Signals: {policyNames[f.policy]}
              </p>
              <button className="dispatch" onClick={phone.home}>
                View the pennant in my loft <ArrowRight />
              </button>
            </>
          )}
          {f.experiment && <Forecast experiment={f.experiment} />}
          {!done && f.experiment && !f.observation && (
            <>
              <h3>Choose live signal priority</h3>
              <p>
                {policyNames[settings.policy]} is live. Your choice starts a 60-second observation
                in the simulated city.
              </p>
              <div className="festival-decisions">
                {f.experiment.result.map(({ policy }) => (
                  <button
                    key={policy}
                    className="dispatch"
                    onClick={() => {
                      phone.update((j) => ({
                        ...j,
                        festival: choosePolicy(j.festival, policy, settings.policy),
                      }));
                      configure({ policy });
                      select("ops");
                    }}
                  >
                    {settings.policy === policy ? "Keep" : "Use"} {policyNames[policy]}{" "}
                    <ArrowRight size={16} />
                  </button>
                ))}
              </div>
            </>
          )}
          {!f.observation && (
            <>
              <h3>{done ? "Festival recap" : "Live festival totals"}</h3>
              <div className="festival-facts">
                <div>
                  <b>{f.sold}</b>Jars sold
                </div>
                <div>
                  <b>{f.missed}</b>Unfilled
                </div>
                <div>
                  <b>{f.tickets}</b>Tickets
                </div>
              </div>
              <p>
                Observed sales: ${festivalSales(f)} from jars ($12) and tickets ($8). Includes
                existing stock and other deliveries.
              </p>
              {done && <small>This earlier save has no recorded policy experiment.</small>}
            </>
          )}
          {step === 2 && (
            <>
              <p>Eli · “The band’s on. Which signals will keep the crowd moving?”</p>
              <button className="dispatch" onClick={() => select("ops")}>
                <ChartNoAxesCombined size={18} /> Compare at City Hall
              </button>
            </>
          )}
          <p>
            Shipment: {f.shipment} jars · Previous shows averaged {meanOrders} ·{" "}
            {f.shipment === meanOrders
              ? "On target"
              : Math.abs(f.shipment - meanOrders) +
                (f.shipment > meanOrders ? " above" : " below") +
                " average"}
            .
          </p>
          {f.experiment && !f.observation && (
            <button className="station-row" onClick={() => select("ops")}>
              Compare another plan <ArrowRight />
            </button>
          )}
        </>
      )}
      <button
        className="station-row"
        onClick={() => phone.talk(done ? "Sam" : step >= 2 ? "Eli" : step === 1 ? "Jo" : "Sam")}
      >
        Message {done ? "Sam" : step >= 2 ? "Eli" : step === 1 ? "Jo" : "Sam"} <ArrowRight />
      </button>
    </section>
  );
}
