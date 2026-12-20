export interface ProfessionalCase {
  title: string;
  context: string;
  problem: string;
  approach: string;
  outcome: string;
  stack: string[];
}

export interface RepoProject {
  name: string;
  blurb: string;
  lang: string;
  href: string;
  category: "AI & LLM" | "Data & prediction" | "Web3 & smart contracts" | "Games & extensions";
}

export const REPO_CATEGORIES = [
  "AI & LLM",
  "Data & prediction",
  "Web3 & smart contracts",
  "Games & extensions",
] as const;

export const PROFESSIONAL_CASES: ProfessionalCase[] = [
  {
    title: "ICRM stakeholder reporting automation",
    context: "Citi Bank N.A. · Risk & compliance analytics",
    problem:
      "Monthly stakeholder reporting depended on slow manual assembly across Jira sprint data, KPI updates, and operational metrics.",
    approach:
      "Built a Python and pandas ETL that extracted, shaped, and packaged the reporting data into a PowerPoint-ready stakeholder workflow.",
    outcome:
      "Reduced report assembly from roughly four weeks of manual work to about ten minutes while improving repeatability for ICRM teams.",
    stack: ["Python", "pandas", "Jira data", "PowerPoint", "KPI reporting"],
  },
  {
    title: "Plain-English SQL workflow over Snowflake",
    context: "Citi Bank N.A. · Applied AI / RAG",
    problem:
      "Compliance testers needed faster ways to explore a large enterprise dataset without waiting on every ad-hoc SQL request.",
    approach:
      "Supported a Gemini-based RAG workflow that translated plain-English questions into SQL over a 1.5M-row Snowflake dataset, with prompt testing and stakeholder feedback loops.",
    outcome:
      "Helped compliance testers query risk data more independently while keeping the workflow grounded in enterprise data and review practices.",
    stack: ["Gemini", "RAG", "Snowflake", "SQL", "prompt testing"],
  },
  {
    title: "Payments production-support reporting",
    context: "JPMorgan Chase & Co. · via mThree",
    problem:
      "Payments stakeholders needed clearer real-time visibility into processing and smoother pre-deployment checks.",
    approach:
      "Built Tableau and SQL reporting, then automated a pre-deployment checklist with SQL and Excel VBA for onboarding to payment-processing infrastructure.",
    outcome:
      "Improved stakeholder visibility and made release-readiness checks more consistent for payment operations.",
    stack: ["Tableau", "SQL", "Excel VBA", "payments data", "production support"],
  },
] as const;

export const MORE_PROJECTS: RepoProject[] = [
  {
    name: "toxinmap",
    blurb: "EPA facility reports, geographic search and a Three.js globe of reported releases.",
    lang: "TypeScript",
    category: "Data & prediction",
    href: "https://github.com/christianortel/toxinmap",
  },
  {
    name: "rockstar-games-sales",
    blurb: "Cross-platform sales comparisons, interactive charts and a browser SQL lab.",
    lang: "TypeScript",
    category: "Data & prediction",
    href: "https://github.com/christianortel/rockstar-games-sales",
  },
  {
    name: "marketing-analytics-suite",
    blurb:
      "A Streamlit simulator for reallocating a campaign budget across three channels using synthetic returns.",
    lang: "Python",
    category: "Data & prediction",
    href: "https://github.com/christianortel/marketing-analytics-suite",
  },
  {
    name: "chromehearts-price-tracker",
    blurb:
      "A FastAPI and Next.js resale tracker with tested marketplace parsers and a review step for uncertain matches.",
    lang: "Python",
    category: "Data & prediction",
    href: "https://github.com/christianortel/chromehearts-price-tracker",
  },
  // AI & LLM
  {
    name: "livestream-agent-dazzle",
    blurb: "An AI agent experiment for live-stream interaction.",
    lang: "HTML",
    href: "https://github.com/christianortel/livestream-agent-dazzle",
    category: "AI & LLM",
  },
  {
    name: "ChatGPT-Whatsapp",
    blurb: "WhatsApp chatbot bridging conversations to GPT on the go.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/ChatGPT-Whatsapp",
    category: "AI & LLM",
  },
  {
    name: "discord-voice-bot",
    blurb: "Voice-enabled Discord bot experiments.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/discord-voice-bot",
    category: "AI & LLM",
  },
  {
    name: "chatgpt3gametest",
    blurb: "A mini game built entirely by prompting GPT-3 — early LLM tinkering.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/chatgpt3gametest",
    category: "AI & LLM",
  },
  // Data & prediction
  {
    name: "UFC-FightPredictor",
    blurb: "A Streamlit matchup explorer that scores fighters using weighted statistics.",
    lang: "Python",
    href: "https://github.com/christianortel/UFC-FightPredictor",
    category: "Data & prediction",
  },
  {
    name: "premier-league-predictor",
    blurb:
      "A random forest uses rolling form and goals to predict results, tested on the most recent 20% of matches.",
    lang: "Python",
    href: "https://github.com/christianortel/premier-league-predictor",
    category: "Data & prediction",
  },
  {
    name: "toxins-dashboard",
    blurb: "Companion dashboard to toxinmap for environmental data slices.",
    lang: "TypeScript",
    href: "https://github.com/christianortel/toxins-dashboard",
    category: "Data & prediction",
  },
  {
    name: "coldplunge-sauna-redlight-tracker",
    blurb: "Thermal Index compares demand trends for cold plunges, saunas and red light therapy.",
    lang: "TypeScript",
    href: "https://github.com/christianortel/coldplunge-sauna-redlight-tracker",
    category: "Data & prediction",
  },
  // Web3 & smart contracts
  {
    name: "OpenEmoji-NFT",
    blurb: "Open-source emoji NFT collection — Solidity smart contracts.",
    lang: "Solidity",
    href: "https://github.com/christianortel/OpenEmoji-NFT",
    category: "Web3 & smart contracts",
  },
  {
    name: "RealEstateDemo",
    blurb: "Demo for decentralizing property sales as NFTs on EVM chains.",
    lang: "Solidity",
    href: "https://github.com/christianortel/RealEstateDemo",
    category: "Web3 & smart contracts",
  },
  {
    name: "Hotel-Room-NFT-v1",
    blurb: "Tokenized hotel-room access experiment in Solidity.",
    lang: "Solidity",
    href: "https://github.com/christianortel/Hotel-Room-NFT-v1",
    category: "Web3 & smart contracts",
  },
  {
    name: "GreedyBot",
    blurb: "Crypto trading bot v1.1 — signals and automated execution.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/GreedyBot",
    category: "Web3 & smart contracts",
  },
  {
    name: "mytestnetprojects",
    blurb: "A grab bag of local EVM testnet experiments.",
    lang: "Solidity",
    href: "https://github.com/christianortel/mytestnetprojects",
    category: "Web3 & smart contracts",
  },
  // Games & extensions
  {
    name: "flappy-bird",
    blurb: "Polished browser remake of Flappy Bird as a static web app.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/flappy-bird",
    category: "Games & extensions",
  },
  {
    name: "interactivebuddy-v2",
    blurb: "Remake of the original Newgrounds Interactive Buddy flash game.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/interactivebuddy-v2",
    category: "Games & extensions",
  },
  {
    name: "bionicreader-google-extension",
    blurb: "Privacy-first focus-reading Chrome extension for calmer web reading.",
    lang: "JavaScript",
    href: "https://github.com/christianortel/bionicreader-google-extension",
    category: "Games & extensions",
  },
  {
    name: "personal-portfolio",
    blurb: "The source for this website, including the scroll-controlled 3D badge and Orbit Run.",
    lang: "TypeScript",
    href: "https://github.com/christianortel/personal-portfolio",
    category: "Games & extensions",
  },
];
