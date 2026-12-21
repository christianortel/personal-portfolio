import { useState, type ComponentProps } from "react";
import {
  ChevronRight,
  Coins,
  Trophy,
  Check,
  Dumbbell,
  Anchor,
  ArrowUpRight,
  Activity,
  Eye,
} from "lucide-react";
import type { Phone } from "./Phone";
import {
  baseline,
  goods,
  funds,
  equip,
  purchase,
  credit,
  meets,
  weekOf,
  lifts,
  type Journey,
  appointments,
  hasRod,
  marketPrice,
  checkout,
  recovery,
} from "./progress";
import { isFurnishing, loftItems } from "./loftProgress";
import { collectLoftReward, loftReward } from "./loftRewards";
import { launchComparison } from "./trainingImpact";
import { residentRequest, collectRequest } from "./socialJourney";
import { musicStations } from "./music";
import { seconds, placing, rivals } from "./racing";
import { checkpoints } from "./control";
import { stations, type Exercise } from "./workoutLogic";
import { VOLUNTEERING, CERTIFICATIONS } from "./background";

import { clockLabel } from "./control";
const exercises = Object.keys(stations) as Exercise[];
const labs = [
  [
    "What tells you which question a study was designed to answer?",
    ["The title alone", "The stated objective and methods", "The number of shares"],
    1,
  ],
  [
    "Where can you check who paid for a study?",
    ["Funding and disclosures", "The abstract length", "Journal logo"],
    0,
  ],
  [
    "What should accompany a research summary?",
    ["A sales link", "A star rating", "The original reference and limitations"],
    2,
  ],
] as const;
function Quiz({ pass, complete }: { pass: boolean; complete: () => void }) {
  const [i, set] = useState(0),
    [miss, show] = useState(false);
  const q = labs[i];
  return pass ? (
    <strong>
      <Check size={18} /> Source check complete
    </strong>
  ) : (
    <>
      <h3>Source check · {i + 1}/3</h3>
      <p>{q[0]}</p>
      {q[1].map((a, n) => (
        <button
          className="station-row"
          key={a}
          onClick={() => {
            show(n !== q[2]);
            if (n === q[2]) {
              if (i === 2) complete();
              else set(i + 1);
            }
          }}
        >
          {a}
        </button>
      ))}
      {miss && <small role="status">Try another source.</small>}
    </>
  );
}
function Charts({ j, hour, demand }: { j: Journey; hour: number; demand: number }) {
  const sessions = j.sessions,
    weekdays = new Set(sessions.map((e) => new Date(e.date).toDateString()));
  const peak = Math.max(1, ...sessions.map((e) => e.score));
  const crowd = (h: number) =>
    Math.min(
      40,
      Math.round(
        demand * (3 + 16 * Math.exp(-(((h - 7) / 2) ** 2)) + 24 * Math.exp(-(((h - 18) / 3) ** 2))),
      ),
    );
  const n = crowd(hour);
  return (
    <>
      <h3>
        {j.sets} sets · {weekdays.size} active days
      </h3>
      <small>
        Last {sessions.length} logged sets · {sessions.reduce((n, e) => n + e.reps, 0)} total reps,
        splits and strokes
      </small>
      {sessions.length > 0 && (
        <>
          <h3>Set scores</h3>
          <div className="club-chart">
            {sessions.slice(-20).map((e) => (
              <i
                key={e.date}
                title={stations[e.exercise].name + " · " + e.score}
                style={{ height: (100 * e.score) / peak + "%" }}
              />
            ))}
          </div>
        </>
      )}
      <h3>Exercise mix</h3>
      {exercises.map((k) => (
        <label className="skill-row" key={k}>
          {stations[k].name}
          <progress
            max={sessions.length || 1}
            value={sessions.filter((e) => e.exercise === k).length}
          />
          {sessions.filter((e) => e.exercise === k).length}
        </label>
      ))}
      <h3>Club model · {clockLabel(hour)}</h3>
      <small>Simulation only · members by hour, midnight to midnight</small>
      <div className="club-chart">
        {Array.from({ length: 24 }, (_, h) => (
          <i
            key={h}
            title={clockLabel(h) + " · " + crowd(h)}
            style={{
              height: crowd(h) * 2.5 + "%",
              background: h === Math.floor(hour) ? "#ed773a" : undefined,
            }}
          />
        ))}
      </div>
      <p>
        {n} of 40 spots occupied · {Math.round((n / 40) * 100)}% utilization · {n * 5} coins at 5
        per visit
      </p>
      <h3>Training log</h3>
      {sessions
        .slice()
        .reverse()
        .map((e) => (
          <article key={e.date}>
            <b>
              {stations[e.exercise].name} · {e.score} pts
            </b>
            <small>
              {new Date(e.date).toLocaleString()} · {e.reps}{" "}
              {stations[e.exercise].unit.toLowerCase()}
            </small>
          </article>
        ))}
    </>
  );
}
type Props = ComponentProps<typeof Phone>;

function LoftRewards({ progress, spots, update, home, live, event, panel }: Props) {
  const { count, atHome, next } = loftReward(progress, spots);
  if (panel === "staff" && !atHome) return null;
  if (panel === "wallet" && (!next || count < next.target || !live || event === "race"))
    return null;
  if (!next) return <small>All loft rewards collected</small>;
  const earned = count >= next.target;
  return (
    <article>
      <strong>Loft reward · {next.coins} coins</strong>
      <small>
        Trophies · {count} / 6 · Reward at {next.target}
      </small>
      {earned && atHome ? (
        <button
          className="station-row"
          onClick={() => update((d) => collectLoftReward(d, progress, spots, next.target))}
        >
          <Trophy size={16} /> Collect {next.coins} coins <Check size={16} />
        </button>
      ) : earned && live && event !== "race" ? (
        <button className="station-row" onClick={home}>
          Visit loft for reward <ChevronRight size={16} />
        </button>
      ) : (
        <small>{earned ? "Ready at the loft" : "Earn trophies around the harbor"}</small>
      )}
    </article>
  );
}

export default function Apps(props: Props) {
  const [cart, pack] = useState<string[]>([]);
  const {
    panel,
    progress: p,
    action,
    select,
    update,
    configure,
    settings: s,
    hour,
    launch,
    go,
    subject,
    album,
  } = props;
  const j = p.journey,
    balance = funds(j, p.coins.length);
  const preview = (g: (typeof goods)[number]) =>
    props.live &&
    props.event !== "race" &&
    isFurnishing(g.id) &&
    !j.owned.includes(g.id) && (
      <button
        className="station-row"
        onClick={() => action("previewLoft", g.id)}
        aria-label={"Preview " + g.label + " in loft"}
      >
        <Eye size={16} />
        Preview in loft <ChevronRight size={16} />
      </button>
    );
  const row = (label: string, key: string, note?: string) => (
    <button key={key} className="station-row" onClick={() => action(key)}>
      <span>
        {label}
        {note && <small>{note}</small>}
      </span>
      <ChevronRight size={17} />
    </button>
  );
  const wallet = (
    <div className="phone-status">
      <Coins />{" "}
      <b>
        {balance} {balance === 1 ? "coin" : "coins"}
      </b>
      <span>{p.coins.length} street finds</span>
    </div>
  );
  switch (panel) {
    case "news":
      return (
        <>
          <h3>Harbor news · {clockLabel(hour)}</h3>
          {row(
            "Harbor Festival",
            "festival",
            j.festival.stage === "done"
              ? "Review the final tally"
              : "Sam needs a shipment for College Lane",
          )}
          <article>
            <strong>
              {props.event === "race" ? "Approaches closed for racing" : "Harbor Race Day"}
            </strong>
            <p>
              {j.finish
                ? "You placed #" +
                  placing(j.finish.ms) +
                  " in " +
                  seconds(j.finish.ms) +
                  ". " +
                  j.finish.visits +
                  " visits recorded during the ride."
                : "Coach Atlas is recruiting riders for a four-gate circuit through the eastern waterfront."}
            </p>
            {row("Race desk", "events")}
          </article>
          <article>
            <strong>South Quay · Supply run</strong>
            <p>
              Each courier run restocks the Tallownaise counter with up to four jars. Race crowds
              buy three at a time.
            </p>
            {row("Deliver supplies", "jobs")}
            {row("City operations", "ops")}
          </article>
          {j.catchName && (
            <article>
              <strong>Marina log</strong>
              <p>
                {j.catchName} · {j.length} cm
              </p>
              {row("Angler log", "angler")}
            </article>
          )}
          {row("Today's appointments", "planner")}
        </>
      );
    case "decor":
      return (
        <>
          <h3>Harbor Loft</h3>
          <LoftRewards {...props} />
          <div className="switches">
            {(["bay", "pine", "dusk"] as const).map((decor, i) => (
              <button
                key={decor}
                aria-pressed={j.decor === decor}
                onClick={() => update((d) => ({ ...d, decor }))}
              >
                {["Bay", "Pine", "Dusk"][i]}
              </button>
            ))}
          </div>
          <label className="os-line">
            Mirror lounge layout
            <input
              type="checkbox"
              checked={j.mirror}
              onChange={() => update((d) => ({ ...d, mirror: !d.mirror }))}
            />
          </label>
          {props.live && props.event !== "race" && (
            <button className="dispatch" onClick={props.home}>
              View layout <ChevronRight />
            </button>
          )}
          {goods
            .filter((g) => loftItems.some((k) => k === g.id))
            .map((g) => {
              const hidden = j.hidden.includes(g.id);
              return (
                <article key={g.id}>
                  <strong>{g.label}</strong>
                  {preview(g)}
                  {j.owned.includes(g.id) ? (
                    <label className="os-line">
                      On display
                      <input
                        type="checkbox"
                        checked={!hidden}
                        onChange={() =>
                          update((d) => ({
                            ...d,
                            hidden: hidden
                              ? d.hidden.filter((k) => k !== g.id)
                              : [...d.hidden, g.id],
                          }))
                        }
                      />
                    </label>
                  ) : (
                    row(
                      g.price ? "Market · " + marketPrice(j, g.price) + " coins" : "Weekly meet",
                      g.price ? "shop" : "events",
                    )
                  )}
                </article>
              );
            })}
        </>
      );
    case "planner":
      return (
        <>
          <h3>Harbor time · {clockLabel(hour)}</h3>
          {appointments.map(([at, title, name, key]) => (
            <article key={at}>
              <label className="os-line">
                {clockLabel(at)} · {title}
                <input
                  type="checkbox"
                  checked={j.schedule.includes(key)}
                  aria-label={"Remind me · " + title}
                  onChange={() => {
                    if (!j.schedule.includes(key)) configure({ hour, clock: true });
                    update((d) => ({
                      ...d,
                      schedule: d.schedule.includes(key)
                        ? d.schedule.filter((k) => k !== key)
                        : [...d.schedule, key],
                    }));
                  }}
                />
              </label>
              {row("Meet " + name, "appointment:" + key, "Set city time to " + clockLabel(at))}
            </article>
          ))}
        </>
      );
    case "quests":
      return (
        <>
          <h3>Resident requests</h3>
          {row("Harbor Festival", "festival", "Inventory, logistics and traffic")}
          {["Captain Sal", "Coach Atlas", "Jules", "Imani", "Eli", "Jo", "Miles"].map((name) => {
            const task = residentRequest(name, p, j);
            return (
              <article key={name}>
                <strong>{name}</strong>
                <p>{task?.description ?? "All rewards collected"}</p>
                {task &&
                  (task.ready ? (
                    <button
                      className="station-row"
                      onClick={() => update((d) => collectRequest(d, p, name, task.key))}
                    >
                      Collect {task.coins} coins
                      <Check size={16} />
                    </button>
                  ) : task.target === "photo" ? (
                    <button className="station-row" onClick={props.photo}>
                      Open camera
                      <ChevronRight />
                    </button>
                  ) : (
                    row("Go", task.target)
                  ))}
              </article>
            );
          })}
        </>
      );
    case "staff":
      return (
        <>
          <LoftRewards {...props} />
          {props.spots.map((point) => (
            <button
              key={point.label}
              className="station-row"
              onClick={() => action(point.action, point.label)}
            >
              <span>
                {point.action === "talk" ? "Talk to " : ""}
                {point.label}
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          {row("Overview", "panel")}
        </>
      );
    case "wallet":
      return (
        <>
          {wallet}
          <LoftRewards {...props} />
          {row("Visit market", "shop")}
          {row("Backpack", "bag")}
          <h3>Activity</h3>
          {[...j.ledger].reverse().map((e, i) => (
            <div className="os-line" key={i}>
              {e.reason}
              <b>
                {e.delta > 0 ? "+" : ""}
                {e.delta}
              </b>
            </div>
          ))}
          <div className="os-line">
            Street coins<b>+{p.coins.length}</b>
          </div>
        </>
      );
    case "shop":
    case "bag": {
      const market = panel === "shop";
      const basket = goods.filter((g) => cart.includes(g.id) && !j.owned.includes(g.id));
      const total = basket.reduce((sum, g) => sum + marketPrice(j, g.price), 0);
      return (
        <>
          {wallet}
          <div className="switches">
            {["Backpack", "Market"].map((k, i) => (
              <button
                key={k}
                aria-pressed={!!i === market}
                onClick={() => select(i ? "shop" : "bag")}
              >
                {k}
              </button>
            ))}
          </div>
          {market && props.shops && (
            <article>
              <strong>Tallownaise · market counter</strong>
              <small>
                {props.shops.jars} jars on hand · {props.shops.sold} sold · {props.shops.restocks}{" "}
                supply runs
              </small>
              {row("Dispatch supplies", "jobs")}
            </article>
          )}
          {market && basket.length > 0 && (
            <article>
              <strong>Basket · {total} coins</strong>
              <p>{basket.map((g) => g.label).join(" · ")}</p>
              <button
                className="dispatch"
                disabled={total > balance}
                onClick={() => {
                  update((d) =>
                    checkout(
                      d,
                      basket.map((g) => g.id),
                      p.coins.length,
                    ),
                  );
                  pack([]);
                }}
              >
                {total > balance
                  ? "Need " + (total - balance) + " more coins"
                  : "Check out · " + total + " coins"}
              </button>
            </article>
          )}
          {market && j.stats.charisma >= 20 && (
            <small>Local discount · save one coin on items priced four and up</small>
          )}
          {goods.map((g) => {
            const price = marketPrice(j, g.price);
            const owned = j.owned.includes(g.id),
              active =
                g.slot === "outfit"
                  ? s.outfit === (g.id === "kit" ? 3 : 4)
                  : j.equipped.includes(g.id);
            if (!market && !owned) return null;
            const unlock = !owned && !g.price;
            return (
              <article key={g.id}>
                <strong>{g.label}</strong>
                <small>{g.note}</small>
                {market && preview(g)}
                <button
                  className="station-row"
                  disabled={!owned && balance < price}
                  onClick={() => {
                    if (unlock) return g.id === "rod" ? go(0) : select("events");
                    if (!owned) return update((d) => purchase(d, g.id, p.coins.length));
                    if (g.slot === "outfit")
                      return configure({ outfit: active ? 0 : g.id === "kit" ? 3 : 4 });
                    if (g.slot === "garage") return select("garage");
                    if (g.slot === "gift" || g.slot === "loft") return props.home();
                    update((d) => equip(d, g.id));
                  }}
                >
                  {unlock
                    ? g.id === "rod"
                      ? "Go to marina"
                      : "Weekly meet"
                    : !owned
                      ? "Buy · " + price + " coins"
                      : g.slot === "garage"
                        ? "Garage"
                        : g.slot === "gift" || g.slot === "loft"
                          ? "View in loft"
                          : active
                            ? "Unequip"
                            : "Equip"}
                  <ChevronRight size={16} />
                </button>
                {market && !owned && g.price > 0 && (
                  <button
                    className="resale"
                    aria-pressed={cart.includes(g.id)}
                    onClick={() =>
                      pack((a) => (a.includes(g.id) ? a.filter((id) => id !== g.id) : [...a, g.id]))
                    }
                  >
                    {cart.includes(g.id) ? "Remove from basket" : "Add to basket"}
                  </button>
                )}
                {owned && g.price > 0 && (
                  <button
                    className="resale"
                    disabled={active}
                    onClick={() =>
                      update((d) =>
                        d.owned.includes(g.id)
                          ? credit(
                              { ...d, owned: d.owned.filter((id) => id !== g.id) },
                              "Sold " + g.label,
                              Math.floor(g.price / 2),
                            )
                          : d,
                      )
                    }
                  >
                    Sell · {Math.floor(g.price / 2)} coins
                  </button>
                )}
              </article>
            );
          })}
          {!market && (
            <>
              {!j.owned.length && <p>No gear yet. A free rod is waiting at East Marina.</p>}
              {row("Fishing gear & catches", "angler")}
            </>
          )}
        </>
      );
    }
    case "angler":
      return (
        <>
          <div className="phone-status">
            <Anchor />
            <b>{p.fish} caught</b>
            <span>{p.rare} rare</span>
          </div>
          {j.catchName && (
            <h3>
              Last catch · {j.catchName} {j.length} cm
            </h3>
          )}
          <button className="dispatch" onClick={() => go(0)}>
            East Marina <ChevronRight />
          </button>
          {hasRod(j) ? (
            row("Cast a line", "fishing")
          ) : j.owned.some((k) => k === "carbon" || k === "rod") ? (
            <button
              className="station-row"
              onClick={() => update((d) => equip(d, d.owned.includes("carbon") ? "carbon" : "rod"))}
            >
              Equip rod
            </button>
          ) : (
            <p>Pick up the free rod from the bucket at East Marina.</p>
          )}
          <button className="station-row" onClick={() => launch("aquarium")}>
            Aquarium & field journal <ChevronRight />
          </button>
          {j.stock > 0 && (
            <button
              className="station-row"
              onClick={() =>
                update((d) => (d.stock ? credit({ ...d, stock: 0 }, "Catch sale", d.stock) : d))
              }
            >
              Settle previous catches · {j.stock} coins
            </button>
          )}
          {hasRod(j) && row("Tackle & gear", "gear")}
          {row("Rods & equipment", "bag")}
        </>
      );
    case "gallery":
      return (
        <>
          <button className="dispatch" onClick={props.photo}>
            Open camera <ChevronRight />
          </button>
          <p>
            {p.photos} photos · {p.photoSpots.length} districts
          </p>
          {album.length > 0 && <small>Recent shots on this visit</small>}
          {album.map((url, i) => (
            <article key={i}>
              <img src={url} alt={"City shot " + (album.length - i)} />
            </article>
          ))}
        </>
      );
    case "fitness":
      return (
        <>
          <div className="phone-status">
            <Activity />
            <b>Energy {j.energy}%</b>
            <span>{j.sets} sets</span>
          </div>
          <button className="dispatch" onClick={() => action("gym")}>
            <Dumbbell size={18} />
            Enter Ortel Athletics <ChevronRight />
          </button>
          {row("Rooftop club", "roof")}
          {row("Kraken recovery", "recovery")}
          <h3>Character</h3>
          {Object.entries(j.stats).map(([k, v]) => (
            <label className="skill-row" key={k}>
              {k}
              <progress max="100" value={v} />
              {v}
            </label>
          ))}
          {row("Records & club statistics", "club")}
          {row("Weekly meet", "events")}
          {j.bestLap && row("Race record · " + seconds(j.bestLap.ms), "events")}
          {row("Peptipedia library", "research")}
          <h3>Training</h3>
          {exercises.map((k) =>
            row(stations[k].name, k, lifts[k].join(" + ") + " · " + (j.best[k] || 0) + " best"),
          )}
        </>
      );
    case "club":
      return (
        <>
          <Charts j={j} hour={hour} demand={s.demand ?? 1} />
          {row("Training", "fitness")}
        </>
      );
    case "events":
      return (
        <>
          <section className="race-card">
            <small>COACH ATLAS · 4 GATES</small>
            <h3>Harbor Race Day</h3>
            <small>
              Bike launch {j.stats.cycling > baseline.cycling && "· start → now "}
              {launchComparison(j.stats.cycling, s)} m/s²
            </small>
            <p>
              {j.finish
                ? "Finish · #" + placing(j.finish.ms) + " in " + seconds(j.finish.ms)
                : "Join my waterfront circuit. The clock starts on the bike at College Lane."}
            </p>
            <label className="os-line">
              Steering assist
              <input
                type="checkbox"
                checked={j.assisted}
                onChange={() => update((d) => ({ ...d, assisted: !d.assisted }))}
              />
            </label>
            {props.event === "race" ? (
              <>
                <button className="dispatch" onClick={() => select(null)}>
                  Resume ride
                </button>
                {row("Leave race", "cancelRace")}
              </>
            ) : (
              <button
                className="dispatch"
                disabled={props.bike === "loading" || props.bike === "unavailable"}
                onClick={props.trial}
              >
                {props.bike === "loading"
                  ? "Loading bike…"
                  : props.bike === "unavailable"
                    ? "Bike unavailable"
                    : (j.finish ? "Race again" : "Start race") + " · 10 energy"}{" "}
                <ChevronRight />
              </button>
            )}
          </section>
          {j.finish && (
            <>
              <h3>Last ride · splits</h3>
              {j.finish.splits.map((ms, i) => (
                <div className="os-line" key={i}>
                  {checkpoints[i].district}
                  <b>{seconds(ms)}</b>
                </div>
              ))}
              <p>
                {j.finish.visits} visits · {j.finish.jars} jars sold · ${j.finish.sales} simulated
                sales
              </p>
              {row("Review city impact", "ops")}
            </>
          )}
          <h3>Course records · simulated rivals</h3>
          {[...rivals, ...(j.bestLap ? [["Your best", j.bestLap.ms] as const] : [])]
            .sort((a, b) => a[1] - b[1])
            .map(([name, time], i) => (
              <div className="os-line" key={name}>
                {i + 1}. {name}
                <b>{seconds(time)}</b>
              </div>
            ))}
          {row(
            "Train with Atlas",
            "fitness",
            "Energy " + j.energy + "% · cycling " + j.stats.cycling,
          )}
          <div className="phone-status">
            <Trophy />
            <b>Weekly meet</b>
            <span>8 coins per win</span>
          </div>
          <p>First win in each event earns a prize. New meet every Monday, UTC.</p>
          {meets.map((k, i) =>
            row(
              k,
              "meet:" + i,
              (j.week === weekOf(Date.now()) && j.wins.includes(k) ? "Champion · " : "") +
                (j.best[k] ?? 0) +
                " personal best",
            ),
          )}
          {row("Training", "fitness")}
        </>
      );
    case "recover":
      return (
        <>
          <h3>Kraken · {j.energy}% energy</h3>
          <p>In-game recovery · {subject}</p>
          {Object.entries(recovery).map(([key, [title, gain]]) =>
            row(title, key, "+" + gain + " energy"),
          )}
          {row("Sleep at home", "rest", "Full energy · 07:00")}
          {row("Kraken studio", "kraken")}
          <a
            className="paper-btn"
            target="_blank"
            rel="noreferrer"
            href="https://github.com/christianortel/coldplunge-sauna-redlight-tracker"
          >
            Recovery tracker <ArrowUpRight />
          </a>
          {row("Gym floor", "gym")}
        </>
      );
    case "research":
      return (
        <>
          <h3>Peptipedia</h3>
          <p>
            My plain-language encyclopedia pairs topic summaries with the references behind them.
            The research library is separate from the storefront.
          </p>
          <a className="paper-btn" href="https://peptipedia.xyz" target="_blank" rel="noreferrer">
            Explore Peptipedia <ArrowUpRight />
          </a>
          {row("Molecule challenge", "wiki")}
          <Quiz
            pass={j.claims.includes("sources")}
            complete={() =>
              update((d) =>
                d.claims.includes("sources")
                  ? d
                  : credit({ ...d, claims: [...d.claims, "sources"] }, "Source check", 2),
              )
            }
          />
          {row("Go to rooftop", "roof")}
        </>
      );
    case "credentials":
      return (
        <>
          {CERTIFICATIONS.map((c) => (
            <article key={c.name}>
              <b>{c.name}</b>
              <small>
                {c.issuer} · {c.when}
              </small>
              <p>{c.note}</p>
            </article>
          ))}
        </>
      );
    case "mentor":
    case "music":
    case "hackathons":
      return (
        <>
          {VOLUNTEERING.filter((v) =>
            panel === "mentor"
              ? v.org.includes("Suffolk")
              : panel === "music"
                ? v.org.includes("Kona")
                : !v.org.includes("Kona") && !v.org.includes("Suffolk"),
          ).map((v) => (
            <article key={v.org}>
              <h3>{v.org}</h3>
              <small>
                {v.role} · {v.when}
              </small>
              <p>{v.note}</p>
            </article>
          ))}
          {panel === "music" && (
            <>
              {musicStations.map((station) => (
                <button
                  key={station.id}
                  className="station-row"
                  aria-pressed={(s.station ?? "auto") === station.id}
                  onClick={() => {
                    configure({ station: station.id });
                    if (!s.music || !props.audio()) action("musicToggle");
                  }}
                >
                  {station.title}
                  {(s.station ?? "auto") === station.id && <Check size={16} />}
                </button>
              ))}
              <button className="dispatch" onClick={() => action("musicToggle")}>
                {s.music && props.audio() ? "Pause music" : "Play music"}
              </button>
              {(["music", "effects"] as const).map((key) => (
                <label key={key} className="os-line">
                  {key === "music" ? "Music" : "Effects"} · {Math.round(s[key] * 100)}%
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step=".01"
                    value={s[key]}
                    onChange={(e) => configure({ [key]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </>
          )}
          {row("All volunteering", "community")}
        </>
      );

    default:
      return null;
  }
}
