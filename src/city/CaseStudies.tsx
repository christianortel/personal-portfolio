import { useState } from "react";
import { FileText, Github, Linkedin, Mail } from "lucide-react";
import { PROFESSIONAL_CASES, type ProfessionalCase } from "@/lib/projects";
import { EMAIL, GITHUB_URL, LINKEDIN_URL, RESUME_URL } from "@/lib/site";
import {
  batches,
  expectedTotal,
  manifest,
  reconcile,
  reportRows,
  reviewCount,
  reviews,
} from "./caseLogic";

export function RecruiterLinks() {
  return (
    <nav aria-label="Résumé and contact" className="recruiter-links">
      <a href={RESUME_URL} target="_blank" rel="noreferrer">
        <FileText size={16} /> Résumé PDF
      </a>
      <a href={"mailto:" + EMAIL} title={EMAIL}>
        <Mail size={16} /> Email
      </a>
      <a href={LINKEDIN_URL} target="_blank" rel="noreferrer">
        <Linkedin size={16} /> LinkedIn
      </a>
      <a href={GITHUB_URL} target="_blank" rel="noreferrer">
        <Github size={16} /> GitHub
      </a>
    </nav>
  );
}

function Learning() {
  const [useId, setUseId] = useState(false);
  const roster = [
    { id: "A17", name: "Sam Lee" },
    { id: "B24", name: "Sam Lee" },
  ];
  const completion = { id: "B24", name: "Sam Lee" };
  const field = useId ? "id" : "name";
  const matched = roster.filter((person) => person[field] === completion[field]);
  return (
    <>
      <strong>One course, two learners named Sam Lee.</strong>
      <p>Assigned: A17 and B24. The transcript records one completion for Sam Lee, ID B24.</p>
      <div className="switches" role="group" aria-label="Match transcript by">
        <button aria-pressed={!useId} onClick={() => setUseId(false)}>
          Name
        </button>
        <button aria-pressed={useId} onClick={() => setUseId(true)}>
          Learner ID
        </button>
      </div>
      <div role="status">
        <b>Matched: {matched.map((p) => p.id).join(", ")}</b>
        <p>
          {useId
            ? "Only B24 has a matching completion. A17 needs a separate check."
            : "The shared name incorrectly credits both learners for a single completion."}
        </p>
      </div>
    </>
  );
}

function Reporting() {
  const [latest, setLatest] = useState(false);
  const rows = reportRows(latest);
  return (
    <>
      <strong>How many tickets are done?</strong>
      <div className="switches" role="group" aria-label="Report basis">
        <button aria-pressed={!latest} onClick={() => setLatest(false)}>
          All updates
        </button>
        <button aria-pressed={latest} onClick={() => setLatest(true)}>
          Latest per ticket
        </button>
      </div>
      <code>{latest ? 'df.drop_duplicates("ticket", keep="last")' : "df"}</code>
      <div role="status">
        <p>{rows.map((row) => row.ticket + ": " + row.state).join(" · ")}</p>
        <b>
          {rows.filter((row) => row.state === "Done").length} of {rows.length}{" "}
          {latest ? "tickets" : "updates"} marked done.
        </b>{" "}
        {latest
          ? "Only A is complete. B reopened before the reporting date."
          : "The log counts B as both done and open. The KPI needs one status per ticket."}
      </div>
    </>
  );
}

function Snowflake() {
  const [distinct, setDistinct] = useState(false);
  return (
    <>
      <strong>How many accounts had a review?</strong>
      <p>{reviews.map((row) => "Review " + row.review + ": " + row.account).join(" · ")}</p>
      <div className="switches" role="group" aria-label="SQL count">
        <button aria-pressed={!distinct} onClick={() => setDistinct(false)}>
          Review rows
        </button>
        <button aria-pressed={distinct} onClick={() => setDistinct(true)}>
          Unique accounts
        </button>
      </div>
      <code>SELECT COUNT({distinct ? "DISTINCT account" : "*"}) FROM reviews;</code>
      <div role="status">
        <b>
          {reviewCount(distinct)} {distinct ? "accounts" : "reviews"}.
        </b>{" "}
        {distinct
          ? "Each account counts once, even when it has multiple reviews."
          : "Valid SQL, wrong unit. Two reviews belong to account A."}
      </div>
    </>
  );
}

function Payments() {
  const [batch, setBatch] = useState(batches[0]);
  const { total, issues } = reconcile(batch.rows);
  const list = (rows: typeof manifest) => rows.map((p) => p.id + " $" + p.dollars).join(" · ");
  return (
    <>
      <strong>Does the payment batch match the manifest?</strong>
      <p>
        Expected: {list(manifest)} (${expectedTotal})
      </p>
      <div className="switches" role="group" aria-label="Payment batch">
        {batches.map((b) => (
          <button key={b.name} aria-pressed={batch === b} onClick={() => setBatch(b)}>
            Batch {b.name}
          </button>
        ))}
      </div>
      <div role="status">
        <code>
          {list(batch.rows)} (${total})
        </code>
        {issues.length ? (
          <>
            <b>Hold: {issues.join(" · ")}.</b>{" "}
            {total === expectedTotal
              ? "The total matches, but the payment IDs do not."
              : "The batch total is off."}
          </>
        ) : (
          <>
            <b>Reconciled.</b> Each ID appears once with the expected amount, regardless of order.
          </>
        )}
      </div>
    </>
  );
}

const examples = {
  learning: Learning,
  reporting: Reporting,
  snowflake: Snowflake,
  payments: Payments,
};

export function CaseStudies({ cases = PROFESSIONAL_CASES }: { cases?: ProfessionalCase[] }) {
  if (!cases.length) return null;
  return (
    <section className="case-studies" aria-label="Professional case studies">
      <h3>Professional case studies</h3>
      {cases.map((item) => {
        const Example = examples[item.id];
        return (
          <details key={item.id}>
            <summary>
              <span>
                {item.title}
                <small>{item.highlight}</small>
              </span>
            </summary>
            <strong>{item.context}</strong>
            <p>{item.problem}</p>
            <p>{item.approach}</p>
            <p>{item.outcome}</p>
            <small>{item.stack.join(" · ")}</small>
            <section className="case-example" aria-label={item.title + " example"}>
              <small>Interactive example · Synthetic data</small>
              <Example />
            </section>
          </details>
        );
      })}
    </section>
  );
}
