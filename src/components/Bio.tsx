import {
  ArrowRight,
  MapPin,
  GraduationCap,
  Palette,
  CodeXml,
  Bot,
  ScanLine,
  HeartHandshake,
} from "lucide-react";
import portrait from "@/assets/portrait.jpg";
export function Bio({ full = false }: { full?: boolean }) {
  const Heading = full ? "h1" : "h2";
  return (
    <section id="about" className="section about">
      <div className="rail bio-layout">
        <figure>
          <img src={portrait} alt="Christian Ortel" width="640" height="640" loading="lazy" />
          <figcaption className="micro">
            <MapPin /> Tampa, Florida
          </figcaption>
        </figure>
        <div className="bio-copy">
          <div className="micro eyebrow">
            {full ? "Profile" : "03"} <i>/</i> About me
          </div>
          <Heading className="display">
            Hi, I’m <em>Christian.</em>
          </Heading>
          <p>
            I’m from New York, studied analytics in Boston and now live in Tampa. My first job in
            banking was behind a teller window. A few years later I was writing SQL to see how
            payments moved through JPMorgan Chase.
          </p>
          <p>
            I like building things around questions I can’t shake. What’s being released into the
            air near my home? That became ToxinMap. Could I make mayonnaise with beef tallow? That
            one turned into a company.
          </p>
          {full ? (
            <>
              <p>
                At PwC, I work on Learning Insights through TEKsystems. A lot of my day comes down
                to getting the details right, like figuring out why one system says someone finished
                a course and another says they didn’t.
              </p>
              <p>
                Outside of work, you’ll usually find me lifting, testing recipes or walking my
                French bulldog, Wagyu.
              </p>
            </>
          ) : (
            <a className="under-link" href="/about">
              More about me <ArrowRight />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
const community = [
  {
    icon: GraduationCap,
    title: "Suffolk Blockchain Club",
    role: "Consultant",
    text: "I helped students choose projects and find their first roles in blockchain, including two developers who joined Koi Network and one who joined Mythical Games.",
  },
  {
    icon: Palette,
    title: "buildspace",
    role: "Nights & Weekends · 2022",
    text: "My dad and I turned his airbrushed horror artwork into digital collectibles. We designed membership tiers around signed prints, shirts and video calls with him.",
  },
  {
    icon: CodeXml,
    title: "MegaVolt Corp",
    role: "Project intern · 2022",
    text: "I worked with Franky Nines and the team behind SupDucks, contributed code to MegaToads and learned how the team ran a creative brand.",
  },
  {
    icon: Bot,
    title: "ETHGlobal",
    role: "Hackathon · 2022",
    text: "We built Greedy Bots on Polygon. Each robot had a unique mix of traits and was designed to give its owner access to a trading bot they could run locally.",
  },
  {
    icon: ScanLine,
    title: "Chainlink",
    role: "Hackathon · 2021",
    text: "We explored how a neural network might flag signs of cancer in CT scans and how patients could control who had access to their images and results.",
  },
  {
    icon: HeartHandshake,
    title: "YWAM Kona",
    role: "Mission Builder · 2021",
    text: "I spent the summer volunteering with Youth With A Mission at the University of the Nations in Hawaii. I worked in the cafeteria and drove our group around the island.",
  },
];

export function Community() {
  return (
    <section className="section community">
      <div className="rail">
        <div className="micro eyebrow">Beyond work</div>
        <h2 className="display">
          Community<span className="period">.</span>
        </h2>
        <div className="columns">
          {community.map(({ title, role, text, icon: Icon }) => (
            <div key={title}>
              <div className="micro">
                <Icon aria-hidden="true" /> {role}
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
