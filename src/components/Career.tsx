import { ArrowRight, Plus, Download } from "lucide-react";
import { RESUME_URL, RESUME_FILENAME } from "@/lib/site";
import { PROFESSIONAL_CASES } from "@/lib/projects";

const jobs = [
  {
    company: "PwC",
    via: "via TEKsystems",
    dates: "Aug 2026 – Present",
    title: "Data & Analytics Analyst, Learning Insights",
    text: "I investigate duplicate learner records, conflicting course completions and mismatched IDs across training systems. I reconcile SQL Server extracts in Alteryx and check mandatory training reports against transcripts and enrollment rules.",
    stack: ["SQL Server", "Toad", "Alteryx"],
  },
  {
    company: "Citi",
    dates: "Jan 2023 – Mar 2026",
    title: "AVP, Data Science Senior Analyst",
    text: "I automated monthly compliance reporting by turning Jira sprint data and performance metrics into PowerPoint slides with Python. I also helped build a Gemini workflow that translated questions into SQL over 1.5 million rows in Snowflake, then ran A/B tests to check how reliably the prompts produced the right query.",
    stack: ["Python", "pandas", "SQL", "Snowflake", "Gemini", "Tableau"],
  },
  {
    company: "JPMorgan Chase",
    via: "via mThree",
    dates: "Oct 2021 – Dec 2022",
    title: "Production Support Analyst",
    text: "I built real-time views of payment processing for client teams in Tableau. I used SQL and Excel VBA to automate the checklist for bringing new clients onto the payments platform.",
    stack: ["SQL", "Tableau", "Excel VBA"],
  },
  {
    company: "iDecentralize Finance",
    dates: "2021 – 2025",
    title: "Co-founder & Blockchain Developer",
    text: "I built contracts and a Node.js backend for a Polygon membership project. Later I built OniGiri, a Python agent that retrieved live CoinMarketCap data and used Llama 3.1 to write market commentary.",
    stack: ["Solidity", "Node.js", "Python", "Llama 3.1"],
  },
  {
    company: "WorldStar HipHop",
    dates: "Nov 2021 – Jan 2022",
    title: "Software Engineer",
    text: "I wrote Ethereum contracts for phased minting and built the pipeline that generated 10,000 unique collectibles. The pipeline combined artwork layers, checked for duplicates and published the metadata to IPFS.",
    stack: ["Solidity", "Node.js", "Ethers.js", "IPFS"],
  },
  {
    company: "Nusr-Et",
    dates: "Aug 2020 – Sep 2021",
    title: "Accounting Analyst",
    text: "I prepared financial statements in Excel covering profit, expenses and deductions, and worked with the payment processor to resolve billing discrepancies.",
    stack: ["Excel", "Reconciliation"],
  },
  {
    company: "TD Bank",
    dates: "Aug 2019 – Mar 2020",
    title: "Bank Teller I",
    text: "I helped customers open and close accounts, apply for loans and resolve compromised card cases in Boston.",
    stack: ["Retail banking"],
  },
];
export function Career({ full = false }: { full?: boolean }) {
  const Heading = full ? "h1" : "h2";
  return (
    <section id="experience" className="section career">
      <div className="rail">
        <div className="micro eyebrow">
          {full ? "Résumé" : "02"} <i>/</i> Career
        </div>
        <div className="section-head">
          <Heading className="display">
            Experience<span className="period">.</span>
          </Heading>
          {full ? (
            <a className="pill solid" href={RESUME_URL} download={RESUME_FILENAME}>
              Download PDF <Download />
            </a>
          ) : (
            <a href="/resume" className="pill line">
              Full résumé <ArrowRight />
            </a>
          )}
        </div>
        <div className="milestone">
          <div className="metric">
            4 weeks <ArrowRight aria-label="down to" /> <span>10 minutes</span>
          </div>
          <p>
            At Citi, I automated a monthly compliance report. My Python pipeline turned Jira data
            and team metrics into a finished PowerPoint deck.
          </p>
        </div>
        <div className="jobs">
          {jobs.slice(0, full ? jobs.length : 3).map((job, index) => (
            <details
              id={index === 3 ? "history" : undefined}
              key={job.company}
              open={full || index === 0}
            >
              <summary>
                <div className="org">
                  {job.company}
                  {job.via && <small>{job.via}</small>}
                </div>
                <span className="job-name">{job.title}</span>
                <span className="dates">{job.dates}</span>
                <Plus className="disclose" />
              </summary>
              <div className="job-body">
                <p>{job.text}</p>
                <ul className="tags">
                  {job.stack.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
        {!full && (
          <a className="under-link" href="/resume#history">
            Earlier roles & credentials <ArrowRight />
          </a>
        )}
      </div>
    </section>
  );
}
export function CaseStudies() {
  return (
    <section className="section examples">
      <div className="rail">
        <div className="micro eyebrow">Enterprise analytics</div>
        <h2 className="display">
          Case studies<span className="period">.</span>
        </h2>
        <div className="jobs">
          {PROFESSIONAL_CASES.map((item) => (
            <details key={item.title}>
              <summary>
                <div className="org">{item.title}</div>
                <Plus className="disclose" />
              </summary>
              <div className="job-body">
                <strong>{item.context}</strong>
                <p>{item.problem}</p>
                <p>{item.approach}</p>
                <p>{item.outcome}</p>
                <ul className="tags">
                  {item.stack.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
export function Education() {
  return (
    <section className="section credentials" id="credentials">
      <div className="rail">
        <div className="micro eyebrow">Education & credentials</div>
        <div className="credentials-grid">
          <div>
            <h2>Suffolk University</h2>
            <h3>BS in Big Data & Business Analytics</h3>
            <p>Cybersecurity concentration · Boston, 2021</p>
            <p>Dean’s List, Trustee Scholarship and Transfer Excellence Award</p>
          </div>
          <div>
            <h3>PCAP · Certified Associate in Python Programming</h3>
            <p>Python Institute · 2025</p>
            <h3>Data Analytics Professional Certificate</h3>
            <p>Google · 2026</p>
            <h3>Production Support</h3>
            <p>mThree · 2021</p>
          </div>
        </div>
      </div>
    </section>
  );
}
