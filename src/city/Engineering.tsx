import { ChevronRight, Clapperboard, Activity } from "lucide-react";
import type { PhoneProps } from "./Phone";
import type { Panel } from "./district";
import type { Sample } from "./control";

export default function Engineering({
  phone,
  select,
  sample,
}: {
  phone: PhoneProps;
  select: (p: Panel) => void;
  sample?: Sample;
}) {
  return (
    <>
      <img
        src="/og/city-v2.jpg"
        alt="Ortel City harbor and downtown streets"
        style={{ width: "100%", display: "block", borderRadius: 8 }}
      />
      <h3>Ortel City</h3>
      <small>Interactive portfolio · React, TypeScript, Three.js, Rapier</small>
      <p>
        I wanted visitors to be able to try my work, even if they only had a minute. The city
        doubles as a playable simulation and a source of synthetic data.
      </p>
      <button className="dispatch" onClick={() => phone.action("tour")}>
        <Clapperboard size={18} /> Recruiter tour · 75 seconds
      </button>
      <h3>How it works</h3>
      <p>
        React handles the phone and portfolio. Three.js draws the visible world, while a fixed 60 Hz
        physics step keeps steering separate from display refresh. Nearby scenery gets more detail
        than distant blocks.
      </p>
      <p>
        At City Hall, the same traffic model powers the street and the experiments. Two runs start
        from matching conditions so you can isolate one intervention. These are simulated outcomes,
        not business results.
      </p>
      {sample?.fps ? (
        <p>
          Recent street sample · {sample.fps} fps · {sample.p95?.toFixed(1)} ms P95 frame time. This
          browser only.
        </p>
      ) : null}
      {phone.live ? (
        <button className="station-row" onClick={() => select("ops")}>
          <Activity size={18} /> Compare signal plans <ChevronRight />
        </button>
      ) : (
        <a className="paper-btn" href="/?view=ops">
          Explore City Hall
        </a>
      )}
      <h3>When graphics aren’t available</h3>
      <p>
        The reader opens my work without downloading the city engine, vehicles or physics. The
        examples use synthetic records to demonstrate reporting logic without exposing employer
        data.
      </p>
      <button className="station-row" onClick={() => select("resume")}>
        Professional case studies <ChevronRight />
      </button>
    </>
  );
}
