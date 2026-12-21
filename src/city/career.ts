import citiLogo from "@/assets/logos/citi.png";
import onigiriLogo from "@/assets/logos/onigiri.png";
import jpmorganLogo from "@/assets/logos/jpmorgan.png";
import idefiLogo from "@/assets/logos/idefi.png";
import worldstarLogo from "@/assets/logos/worldstar.png";
import nusretLogo from "@/assets/logos/nusret.png";
import tdLogo from "@/assets/logos/td.png";
export const EXPERIENCE = [
  {
    co: "PwC (via TEKsystems)",
    logo: null,
    role: "Data & Analytics Analyst, Learning Insights",
    where: "Remote · Tampa, FL",
    when: "Aug 2026 – Present",
    bullets: [
      "Investigate duplicate learner records and discrepancies in course completions with reporting specialists.",
      "Write and validate SQL Server queries in Toad to check learner IDs, curriculum assignments and transcript status.",
      "Help refresh Mandatory Assurance Curriculum reports by loading SQL extracts into Alteryx and reviewing the results with the team.",
    ],
  },
  {
    co: "Citi Bank N.A.",
    logo: citiLogo,
    role: "AVP — Data Science Senior Analyst",
    where: "Tampa, FL",
    when: "Jan 2023 – Mar 2026",
    bullets: [
      "Automated the monthly ICRM stakeholder report with a Python ETL over Jira sprint data and KPIs — turnaround went from 4 weeks of manual work to 10 minutes.",
      "Supported deployment of Google Gemini through a custom RAG framework over a 1.5M-row Snowflake consumer dataset — plain-English-to-SQL with up to four joins for risk and compliance teams.",
      "Designed and ran A/B prompt tests to make generated SQL outputs more reliable for non-technical risk and compliance users.",
      "Implemented data-driven compliance testing and reporting programs with SQL, Python, and SAS in line with the Compliance Testing Plan.",
      "Supported cross-border data access approvals and validated UAT and Production Tableau dashboards monthly for risk stakeholders.",
    ],
  },
  {
    co: "Onigiri",
    logo: onigiriLogo,
    role: "AI Engineer — side venture",
    where: "Remote",
    when: "Oct 2024 – Jan 2025",
    bullets: [
      "Deployed a Llama 3.1-powered Twitter agent on a custom Python RAG framework.",
      "Integrated the CoinMarketCap API to post real-time market-sentiment analysis via the Twitter API.",
      "Packaged the workflow as an on-chain project with a public community and token utility.",
    ],
  },
  {
    co: "JPMorgan Chase & Co.",
    logo: jpmorganLogo,
    role: "Production Support Analyst (via mThree)",
    where: "Tampa, FL",
    when: "Oct 2021 – Dec 2022",
    bullets: [
      "Built Tableau and SQL reporting that gave stakeholders real-time visibility into payment processing for premier clients.",
      "Automated a pre-deployment checklist using SQL + Excel VBA for smoother onboarding to payments infrastructure.",
    ],
  },
  {
    co: "iDecentralize Finance",
    logo: idefiLogo,
    role: "Co-founder & Blockchain Developer",
    where: "Remote",
    when: "Selected projects · 2021–2025",
    bullets: [
      "Shipped a Polygon ERC-721 NFT collection that gated access to an arbitrage flash-loan bot.",
      "Designed the smart-contract and backend stack with Solidity, the OpenZeppelin library, and Node.js.",
      "Featured on Dapp University for the 'Greedy Bots' NFT project.",
    ],
  },
  {
    co: "WorldStar HipHop",
    logo: worldstarLogo,
    role: "Software Engineer",
    where: "Remote",
    when: "Nov 2021 – Jan 2022",
    bullets: [
      "Implemented ERC-721 smart contracts in Solidity with phased minting, token ID management, and metadata reveal; deployed the collection to Ethereum Mainnet.",
      "Programmatically generated 10,000 unique NFTs from layered assets using weighted rarity logic and hash-based deduplication; automated metadata + IPFS publishing with Node.js, Moralis, and Ethers.js.",
    ],
  },
  {
    co: "Nusr-Et",
    logo: nusretLogo,
    role: "Accounting Analyst",
    where: "Boston, MA",
    when: "Aug 2020 – Sep 2021",
    bullets: [
      "Excel pivot-table financial statements covering profit, expenses, and tax deductions; resolved billing/invoice issues with the payment processor Shift5.",
    ],
  },
  {
    co: "TD Bank",
    logo: tdLogo,
    role: "Bank Teller I",
    where: "Boston, MA",
    when: "Aug 2019 – Mar 2020",
    bullets: [
      "Customer-facing work: account setup/closure, loan applications, and resolving compromised-card cases.",
    ],
  },
];
