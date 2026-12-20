import { ArrowRight, MapPin } from "lucide-react";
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
            Hi, I’m Christian<span className="period">.</span>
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
export function Community() {
  return (
    <section className="section community">
      <div className="rail">
        <div className="micro eyebrow">Beyond work</div>
        <h2 className="display">
          Community<span className="period">.</span>
        </h2>
        <div className="columns">
          <div>
            <h3>Hawaii</h3>
            <p>
              In 2021, I volunteered with Youth With A Mission in Kona. I helped in the cafeteria
              and drove groups around the island.
            </p>
          </div>
          <div>
            <h3>Suffolk Blockchain Club</h3>
            <p>
              After graduating, I came back as a consultant to help students choose projects, learn
              development tools and find their first roles.
            </p>
          </div>
          <div>
            <h3>Hackathons</h3>
            <p>
              At Chainlink and ETHGlobal events I worked on projects ranging from access controls
              for medical records to a membership system built on Polygon.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
