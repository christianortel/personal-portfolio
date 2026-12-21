import { useState, type ReactNode } from "react";
import {
  ArrowRight,
  Check,
  CircleCheck,
  Database,
  FileCheck2,
  FileText,
  Link2,
  Play,
  RotateCcw,
  Terminal,
  TicketCheck,
} from "lucide-react";
import "./terminals.css";

type Props = { id: "work" | "labs"; onComplete: () => void };
type Exercise = { onComplete: () => void };
const ledger = [
  { id: "A01", rail: "ACH", state: "held", amount: 500 },
  { id: "A02", rail: "Wire", state: "posted", amount: 910 },
  { id: "A03", rail: "Card", state: "held", amount: 85 },
  { id: "A04", rail: "ACH", state: "posted", amount: 720 },
  { id: "A05", rail: "Wire", state: "held", amount: 820 },
  { id: "A06", rail: "Card", state: "posted", amount: 240 },
  { id: "A07", rail: "ACH", state: "posted", amount: 410 },
];
const challenges = [
  { title: "Filter", goal: "Return only held payments." },
  { title: "Prioritize", goal: "Show held payments of $500 or more, largest first." },
  { title: "Reconcile", goal: "Total posted dollars by rail, highest total first." },
];
const shipments = [
  { lot: "SIM-041", sample: "Cedar", rev: "02" },
  { lot: "SIM-014", sample: "Cedar", rev: "02" },
  { lot: "SIM-041", sample: "Slate", rev: "01" },
];
const documents = [
  { lot: "SIM-041", sample: "Cedar", rev: "01" },
  shipments[2],
  shipments[0],
  shipments[1],
];

export default function Terminals({ id, onComplete }: Props) {
  return <Session key={id} id={id} onComplete={onComplete} />;
}

function Session({ id, onComplete }: Props) {
  const [attempt, restart] = useState(0);
  const [credited, credit] = useState(false);
  const bank = id === "work";
  const Board = bank ? Sql : Archive;
  const Icon = bank ? Terminal : FileCheck2;
  return (
    <section
      className="case-terminal"
      data-desk={id}
      aria-label={bank ? "SQL practice" : "COA matching"}
    >
      <div className="ct-head">
        <Icon size={23} />
        <div>
          <strong>{bank ? "Ortel Bank / SQL" : "Lot archive / COA"}</strong>
          <span>{bank ? "Simulated payments" : "Illustrative records only"}</span>
        </div>
        <button
          type="button"
          title="Restart exercise"
          aria-label="Restart exercise"
          onClick={() => restart(attempt + 1)}
        >
          <RotateCcw size={17} />
        </button>
      </div>
      <Board
        key={attempt}
        onComplete={() => {
          if (!credited) {
            credit(true);
            onComplete();
          }
        }}
      />
    </section>
  );
}

function Progress({
  step,
  title,
  children,
  done,
}: {
  step: number;
  title: string;
  children: ReactNode;
  done: boolean;
}) {
  return (
    <div className="ct-brief">
      <div className="ct-line">
        <strong>{done ? "Complete" : title}</strong>
        <span>{step + 1} / 3</span>
      </div>
      <div className="ct-track" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <i key={i} data-active={step >= i} />
        ))}
      </div>
      <div>{children}</div>
    </div>
  );
}

type Query = { state: string; operator: string; direction: string; aggregate: string };
const blank: Query = { state: "posted", operator: ">", direction: "ASC", aggregate: "COUNT" };
function runQuery(stage: number, q: Query) {
  const rows = ledger.filter((r) => r.state === q.state);
  const direction = q.direction === "ASC" ? 1 : -1;
  if (stage === 2) {
    const totals = [...new Set(rows.map((r) => r.rail))]
      .map((rail) => {
        const amounts = rows.filter((r) => r.rail === rail).map((r) => r.amount);
        const total =
          q.aggregate === "SUM"
            ? amounts.reduce((a, b) => a + b, 0)
            : q.aggregate === "MAX"
              ? Math.max(...amounts)
              : amounts.length;
        return { rail, total };
      })
      .sort((a, b) => direction * (a.total - b.total));
    return {
      rows: totals,
      error:
        q.state !== "posted"
          ? "Only posted payments count toward settlement."
          : q.aggregate !== "SUM"
            ? "Combine all dollars on each rail, not the count or maximum."
            : direction === 1
              ? "The rail with the largest total should lead."
              : "",
    };
  }
  if (stage === 1) {
    const filtered = rows
      .filter((r) =>
        q.operator === ">="
          ? r.amount >= 500
          : q.operator === ">"
            ? r.amount > 500
            : r.amount < 500,
      )
      .sort((a, b) => direction * (a.amount - b.amount));
    return {
      rows: filtered,
      error:
        q.state !== "held"
          ? "Keep posted payments out of the review queue."
          : q.operator !== ">="
            ? "Include A01 at exactly $500 and all larger amounts."
            : direction === 1
              ? "Put the highest amount first."
              : "",
    };
  }
  return {
    rows,
    error: q.state === "held" ? "" : "Posted payments have already cleared. Find the holds.",
  };
}

function Sql({ onComplete }: Exercise) {
  const [stage, advance] = useState(0);
  const [q, setQuery] = useState(blank);
  const [ran, setRan] = useState(false);
  const [source, setSource] = useState(true);
  const current = challenges[stage];
  const result = runQuery(stage, q);
  const passed = ran && !result.error;
  const done = passed && stage === 2;
  function picker(key: keyof Query, label: string, options: string[]) {
    return (
      <select
        aria-label={label}
        disabled={passed}
        value={q[key]}
        onChange={(e) => {
          setQuery({ ...q, [key]: e.target.value });
          setRan(false);
          setSource(true);
        }}
      >
        {options.map((value) => (
          <option key={value} value={value}>
            {key === "state" ? "'" + value + "'" : value}
          </option>
        ))}
      </select>
    );
  }
  const rows = source ? ledger : result.rows;
  const grouped = !source && stage === 2;
  const cash = (n: number) => "$" + n.toLocaleString("en-US");
  return (
    <div className="ct-body">
      <Progress step={stage} title={current.title} done={done}>
        {current.goal}
      </Progress>
      <div className="ct-editor">
        <div>
          <b>SELECT</b>{" "}
          {stage !== 2 ? (
            "*"
          ) : (
            <>
              rail, {picker("aggregate", "Aggregate", ["COUNT", "MAX", "SUM"])}(amount) <b>AS</b>{" "}
              total
            </>
          )}
        </div>
        <div>
          <b>FROM</b> ledger
        </div>
        <div>
          <b>WHERE</b> state = {picker("state", "Payment state", ["posted", "held"])}
        </div>
        {stage === 1 && (
          <div>
            <b>AND</b> amount {picker("operator", "Amount comparison", [">", "<", ">="])} 500
          </div>
        )}
        {stage === 2 && (
          <div>
            <b>GROUP BY</b> rail
          </div>
        )}
        {stage > 0 && (
          <div>
            <b>ORDER BY</b> {stage === 1 ? "amount" : "total"}{" "}
            {picker("direction", "Sort order", ["ASC", "DESC"])}
          </div>
        )}
      </div>
      <div className="ct-line">
        <div className="ct-tabs">
          <button type="button" aria-pressed={source} onClick={() => setSource(true)}>
            Ledger
          </button>
          <button
            type="button"
            aria-pressed={!source}
            disabled={!ran}
            onClick={() => setSource(false)}
          >
            Result
          </button>
        </div>
        <span className="ct-count">
          <Database size={14} />
          {rows.length} rows
        </span>
      </div>
      <table aria-label={source ? "Operations ledger" : "Query result"}>
        <thead>
          <tr>
            {(grouped ? ["rail", "total"] : ["id", "rail", "state", "amount"]).map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) =>
            "total" in row ? (
              <tr key={row.rail}>
                <td>{row.rail}</td>
                <td>{q.aggregate === "COUNT" ? row.total : cash(row.total)}</td>
              </tr>
            ) : (
              <tr key={row.id}>
                <td>{row.id}</td>
                <td>{row.rail}</td>
                <td data-hold={row.state === "held"}>{row.state}</td>
                <td>{cash(row.amount)}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      <div className="ct-message" role="status" data-error={ran && !passed}>
        {ran &&
          (result.error ||
            [
              "Three payments held.",
              "Two holds qualify. A05 leads.",
              "All queries complete. ACH leads with $1,130.",
            ][stage])}
      </div>
      <button
        type="button"
        className="ct-primary"
        disabled={done}
        onClick={() => {
          if (passed) {
            advance(stage + 1);
            setQuery({ ...blank, state: "held" });
            setSource(true);
            setRan(false);
          } else {
            setRan(true);
            setSource(false);
            if (stage === 2 && !result.error) onComplete();
          }
        }}
      >
        {done ? (
          <>
            <CircleCheck size={17} />
            Reconciled
          </>
        ) : passed ? (
          <>
            Next query
            <ArrowRight size={17} />
          </>
        ) : (
          <>
            <Play size={15} fill="currentColor" />
            Run query
          </>
        )}
      </button>
    </div>
  );
}

function Archive({ onComplete }: Exercise) {
  const [matched, setMatched] = useState<number[]>([]);
  const [index, choose] = useState(0);
  const [feedback, message] = useState("");
  const done = matched.length === shipments.length;
  const step = Math.min(matched.length, shipments.length - 1);
  const target = shipments[step],
    doc = documents[index];
  const code = (i: number) => "COA-" + String(i + 1).padStart(2, "0");
  function link() {
    if (doc.lot !== target.lot) return message("Lot mismatch. Check the order of the digits.");
    if (doc.sample !== target.sample)
      return message("The lot matches, but the sample names differ.");
    if (doc.rev !== target.rev) return message("The revision on this copy differs from the tag.");
    const next = [...matched, index];
    setMatched(next);
    message("");
    if (next.length === shipments.length) onComplete();
    else choose(documents.findIndex((_, i) => !next.includes(i)));
  }
  return (
    <div className="ct-body">
      <Progress step={step} title="Match the record" done={done}>
        {done
          ? "All three tags are linked to their records."
          : "Match the lot, sample and revision on each tag to one certificate."}
      </Progress>
      <div className="ct-tag">
        <div className="ct-line">
          <span>
            <TicketCheck size={16} />
            Sample tag
          </span>
          <i aria-hidden="true" />
        </div>
        <div className="ct-line">
          <strong>{target.lot}</strong>
          <b>{target.sample}</b>
          <span>Rev {target.rev}</span>
        </div>
      </div>
      <div className="ct-files">
        {documents.map((_, i) => {
          const linked = matched.includes(i);
          return (
            <button
              type="button"
              key={i}
              aria-label={code(i) + (linked ? ", linked" : "")}
              aria-pressed={i === index}
              disabled={done || linked}
              onClick={() => {
                choose(i);
                message("");
              }}
            >
              {linked ? <Check size={15} /> : <FileText size={15} />}
              {String(i + 1).padStart(2, "0")}
            </button>
          );
        })}
      </div>
      <div className="ct-sheet">
        <div className="ct-line">
          <span>DEMO COPY</span>
          <b>{code(index)}</b>
        </div>
        <strong>Certificate of analysis</strong>
        <div className="ct-line">
          Lot ID<b>{doc.lot}</b>
        </div>
        <div className="ct-line">
          Sample<b>{doc.sample}</b>
        </div>
        <div className="ct-line">
          Revision<b>{doc.rev}</b>
        </div>
        <div className="ct-disclaimer">Fictional metadata. No test results.</div>
      </div>
      <div className="ct-message" role="status" data-error={!!feedback}>
        {feedback ||
          (matched.length > 0 && (
            <>
              {matched.map((i, j) => (
                <span key={i}>
                  <Check size={14} />
                  {shipments[j].sample} {shipments[j].lot} / {code(i)}
                </span>
              ))}
              {done && "Archive complete."}
            </>
          ))}
      </div>
      <button type="button" className="ct-primary" onClick={link} disabled={done}>
        {done ? (
          <>
            <CircleCheck size={17} />
            All records linked
          </>
        ) : (
          <>
            <Link2 size={17} />
            Link {code(index)}
          </>
        )}
      </button>
    </div>
  );
}
