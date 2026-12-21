import type { RoomId } from "./district";
import { clockLabel, type Demo } from "./control";
import { goods } from "./progress";
import { isNight, type Logbook } from "./fishing.ts";
import { visitNotes, type SocialActivity } from "./socialActivity";
import { fishingClue, habitatQuestion } from "./socialFishing";
import { relationship, residentSchedule } from "./social";
import { personalStory } from "./socialStories";
import { settledChoice, type Request } from "./socialJourney";
import type { Journey } from "./progress";

export type CityContext = {
  name: string;
  action: string;
  hour: number;
  rain: boolean;
  event?: string;
  fish: number;
  delivered: boolean;
  recent?: SocialActivity;
  book?: Logbook;
  social?: Pick<Journey, "claims" | "relations" | "festival"> & { request?: Request };
  memory?: {
    catchName: string;
    length: number;
    wins: number;
    gear: string[];
    level: number;
    raceMs?: number;
  };
};

type Destination =
  RoomId | Demo | "jobs" | "ops" | "fitness" | "events" | "shop" | "research" | "festival";

// Both sides of a neighborhood story are written from the speaker's perspective.
type Resident = {
  name: string;
  role: string;
  hello: string;
  // Heard from a third party after the player has spoken with this resident.
  aside: string;
  story: string;
  friend: string;
  connection: string;
  pick: Destination;
  tip: string;
};

const neighbors: Resident[] = [
  {
    name: "Ava",
    aside: "Did Ava offer you change for an hour? Ask for the brass token.",
    role: "Teller",
    hello: "Got a minute? I can make change for an hour.",
    story:
      "On my first day at Ortel Bank I found a brass token in the till. One side said GOOD FOR ONE DANCE.",
    friend: "Miles",
    connection:
      "Miles spent a week finding the other half of the dance hall ticket. We still take a turn on the bank steps on Fridays.",
    pick: "work",
    tip: "I like a good paper trail. Look at how Christian turned Jira data into stakeholder reports.",
  },
  {
    name: "Miles",
    aside: "Did Miles bring up the dance hall? He still counts in threes.",
    role: "Accountant",
    hello: "One visitor, two coffees. That balances.",
    story:
      "I used to keep the books for the old dance hall. When it shut, I saved exactly one ticket stub.",
    friend: "Ava",
    connection:
      "Ava found the matching token. I took a week to admit I had the stub. Had to learn to waltz first.",
    pick: "profile",
    tip: "Balancing a whole city? Start with its maker. Christian's introduction is in City Hall.",
  },
  {
    name: "Jules",
    aside:
      "You talked to Jules? Check those directions. Somehow every shortcut leads to the Arcade.",
    role: "Developer",
    hello: "Perfect timing. I needed a second pair of eyes.",
    story:
      "My first program gave directions around Harbor Square. Every route ended at the arcade. That part was intentional.",
    friend: "Dev",
    connection:
      "Dev put my map in an old cabinet. Nobody played the game for a week. They just kept asking it for directions.",
    pick: "projects",
    tip: "I collect maps that answer questions. Look for the 3D globe of U.S. toxic releases in Code Studio.",
  },
  {
    name: "Nico",
    aside: "You met Nico! Three seconds left on the clock and I still can't watch either.",
    role: "Gamer",
    hello: "You're up. I warmed up the buttons.",
    story:
      "I won my first arcade final with my eyes closed for the last three seconds. Couldn't bear to watch.",
    friend: "Rae",
    connection:
      "Rae caught it all on camera. Turns out I won by one point and then thanked an empty chair.",
    pick: "arcade",
    tip: "Arcade, center cabinet. Harbor Rush. First run for the view, second run for the score. Third one's between us.",
  },
  {
    name: "Rae",
    aside: "You caught Rae off air? That's when the best arcade stories come out.",
    role: "Streamer",
    hello: "We're off air. You get the director's cut.",
    story:
      "My first broadcast had one viewer. Three hours of arcade finals, and I forgot to turn on the mic.",
    friend: "Nico",
    connection:
      "Nico's victory speech to a chair saved the whole show. I added subtitles. The chair declined to comment.",
    pick: "prison",
    tip: "Agent World is my kind of slow TV. Pick one agent in the prison simulation and follow their day.",
  },
  {
    name: "Sam",
    aside: "If Sam offered you a seventh of a sandwich, blame the Quay Sandwich League.",
    role: "Chef",
    hello: "Come in hungry. Even for gossip.",
    story:
      "I started with a folding table on Founders Row. First customer ordered a sandwich cut into seven equal pieces.",
    friend: "Barry",
    connection:
      "Barry wanted one bite for each day of the week. Ate the whole thing by Tuesday. I call that a good review.",
    pick: "ventures",
    tip: "Look for Tallownaise on Founders Row. Beef tallow mayo. I'd put it on a hot, crisp potato.",
  },
  {
    name: "Mina",
    aside: "Did Mina show you that sketch of Suffolk? Count the windows twice.",
    role: "Student",
    hello: "I've got a question in every margin. Want to trade?",
    story:
      "I missed the last bus after my first lecture. Spent the night sketching every lit window on College Lane.",
    friend: "Tess",
    connection:
      "Tess brought me tea and noticed I'd drawn one window too many. I still can't explain the extra one.",
    pick: "school",
    tip: "I'm partial to College Lane. Christian's Suffolk degree and certifications are in Education.",
  },
  {
    name: "Eli",
    aside:
      "You spoke with Eli? Listen to the crosswalk on College Lane. That's where the beat comes from.",
    role: "Musician",
    hello: "Hear that? The crosswalk has excellent timing.",
    story:
      "I played my first Social Club gig to six empty chairs and a vase of lilies. Didn't miss a note.",
    friend: "Kai",
    connection:
      "Kai was behind the curtain arranging the flowers. That's how I got my first encore. Same song, louder.",
    pick: "community",
    tip: "The Social Club is where I found my people. Have a look at Christian's mentoring and volunteering there.",
  },
  {
    name: "Jo",
    aside: "You caught up with Jo? Even the express parcels have trouble keeping up.",
    role: "Courier",
    hello: "I've got a free hand and half a block. What's up?",
    story:
      "My first express job was a box marked THIS WAY UP. It ticked all the way to South Quay.",
    friend: "Luca",
    connection:
      "Luca rode alongside counting the ticks. A hundred and twelve. It was a kitchen timer, and yes, we beat it.",
    pick: "contact",
    tip: "The last stop on my route is the Post Office. Christian's email and resume are there, no stamp needed.",
  },
  {
    name: "Dev",
    aside: "Did Dev mention a spare screw? Check under the start button.",
    role: "Technician",
    hello: "Ignore the spare screw. It's probably mine.",
    story:
      "I rebuilt a cabinet out of two broken ones. The start button rang a doorbell three streets away.",
    friend: "Jules",
    connection:
      "Jules lent me a map program for the cabinet. Kids used it to find the doorbell. I owe that household an apology.",
    pick: "stacker",
    tip: "I test the controls with Sandwich Stacker. Hard to blame the buttons when the lettuce misses by that much.",
  },
  {
    name: "Tess",
    aside: "You've spoken to Tess. Ask Mina for the drawing that made it into the patrol log.",
    role: "Security guard",
    hello: "All quiet on College Lane. Mostly.",
    story:
      "First night on patrol I counted twelve windows above the school gate. Eleven the next morning. Logged it twice.",
    friend: "Mina",
    connection:
      "Mina drew the twelfth window too. I keep that sketch folded inside my logbook. Evidence.",
    pick: "ops",
    tip: "Check City operations after dark. You can see who's out and who's gone home.",
  },
  {
    name: "Kai",
    aside: "Did Kai have lilies handy? That's the front row at the Social Club.",
    role: "Florist",
    hello: "Hold these stems a second, would you?",
    story:
      "I learned floristry by rescuing the arrangements left behind after shows. Every Sunday my kitchen looked like a wedding.",
    friend: "Eli",
    connection:
      "Eli once played a whole set just for my lilies. We trade now: one bouquet for one song.",
    pick: "community",
    tip: "Try the Social Club on College Lane. I go for music; the portfolio there covers volunteering and hackathons.",
  },
  {
    name: "Imani",
    aside: "You talked to Imani? Leave Wednesday lunch open for a puzzle.",
    role: "Analyst",
    hello: "I've got a theory. Let's see if it holds.",
    story:
      "I once plotted every late lunch I took in a month. A perfect spike on Wednesdays. My calendar was empty.",
    friend: "Otis",
    connection:
      "Otis brings a new puzzle every Wednesday at noon. Mystery solved. Lunch still late.",
    pick: "labs",
    tip: "I like checking the details twice. At Motionless Labs I start with the batch documentation.",
  },
  {
    name: "Otis",
    aside: "You got a word in with Otis? Check the morning paper for a clue.",
    role: "Researcher",
    hello: "I was just about to write that down. What was it?",
    story:
      "I used to tuck a puzzle into the morning paper. Someone always slipped the answer back under my door.",
    friend: "Imani",
    connection:
      "Imani gave herself away by graphing the clues. Now we solve one together every Wednesday.",
    pick: "labs",
    tip: "I'm a footnotes person. At Motionless Labs I'd start with the research catalog and batch documentation.",
  },
  {
    name: "Bea",
    aside: "Did Bea say 'quite' or 'quiet'? The quay still hasn't settled that one.",
    role: "Editor",
    hello: "An open notebook and a sharp pencil. Go on.",
    story:
      "My first correction in the city paper changed 'a quiet quay' to 'a quite quiet quay.' The letters poured in.",
    friend: "Vincent",
    connection:
      "Vincent sent a painting as a rebuttal. A full brass band on the quay. We printed it, without a caption.",
    pick: "wiki",
    tip: "Peptipedia is the plain-language peptide encyclopedia. I like starting with a definition and following the references.",
  },
  {
    name: "Luca",
    aside: "You spoke to Luca? Ask what makes a better pacer, a stopwatch or the post.",
    role: "Cyclist",
    hello: "Easy pace today. That's what I told my knees.",
    story:
      "I trained for my first time trial on a borrowed bike with no stopwatch. I raced the post instead.",
    friend: "Jo",
    connection:
      "Jo let me pace a ticking parcel to the quay. Fastest hundred and twelve seconds of my life.",
    pick: "jobs",
    tip: "Take a bicycle through the harbor gates. Clocktower Plaza first, South Quay last.",
  },
  {
    name: "Noor",
    aside: "Did Noor recognize you by the sound of your engine?",
    role: "Mechanic",
    hello: "Give me the short version. Or make the noise it makes.",
    story:
      "I learned engines by ear at Ortel Auto. For years I could tell who'd arrived before the garage door opened.",
    friend: "Max",
    connection:
      "Max fooled me once with a tin cup and a comb. Sounded exactly like my first car starting in winter.",
    pick: "kraken",
    tip: "I like seeing how things fit together. Pull up Kraken's cold plunge and sauna studio for a closer look.",
  },
  {
    name: "Max",
    aside: "Did Max do the cold start impression? All that noise from one tin cup.",
    role: "Apprentice",
    hello: "I can fix that! Wait, what are we fixing?",
    story:
      "I auditioned for the garage by doing engine impressions. I had a comb, a tin cup and a lot of confidence.",
    friend: "Noor",
    connection:
      "Noor hired me on the spot. First assignment: find the rattle in the cup. Loose handle.",
    pick: "rush",
    tip: "Try Harbor Rush. All the speed, none of the oil changes.",
  },
  {
    name: "Captain Sal",
    aside: "You spoke to Captain Sal? Six feet under sail still counts as a maiden voyage.",
    role: "Harbor skipper",
    hello: "Permission to come aboard granted. Mind the bucket.",
    story:
      "My first boat was a bathtub with a sail. Made it six feet from the quay. A personal best at the time.",
    friend: "Barry",
    connection:
      "Barry sold tickets for the return voyage. I walked back. He refunded everybody in sandwiches.",
    pick: "fishing",
    tip: "Come cast a line. I'll keep the log, you keep the story about the one that got away.",
  },
  {
    name: "Barry",
    aside: "Did Barry ask for a ruling on sandwiches? I'm voting for triangles.",
    role: "Sandwich umpire",
    hello: "Official ruling: a hot dog is under review.",
    story:
      "I founded the Quay Sandwich League after an argument over diagonal cuts. Membership is up to two, counting me twice.",
    friend: "Sam",
    connection:
      "Sam once cut my lunch into seven portions without losing a single pickle. That's a league record.",
    pick: "stacker",
    tip: "Sandwich Stacker is the qualifying round. My clipboard is ready.",
  },
  {
    name: "Vincent",
    aside: "Did Vincent ask you to pose? The best light in that studio is under the pier.",
    role: "Underwater portraitist",
    hello: "Hold that pose. Do you happen to have fins?",
    story:
      "I painted the harbor for ten years before it occurred to me that all my subjects lived below the frame.",
    friend: "Bea",
    connection:
      "Bea printed my painting of a brass band on the quay. Nobody spotted the tiny conductor under the water.",
    pick: "aquarium",
    tip: "The aquarium is my gallery. I work in watercolors, for obvious reasons.",
  },
  {
    name: "Coach Atlas",
    aside: "You talked to Coach Atlas? There's a reason the record board is in ink.",
    role: "Floor coach",
    hello: "Chalk on the hands, pencil behind the ear. That's my uniform.",
    story:
      "I used to write the club records in chalk on the floor. Then the cleaner had a particularly productive Monday.",
    friend: "Max Power",
    connection: "Max Power knew every score by heart. We rebuilt the board from memory. In ink.",
    pick: "fitness",
    tip: "Pick a station and give me one number to write down. Your training log keeps the rest.",
  },
  {
    name: "Max Power",
    aside: "You met Max Power? Nobody else could put the whole scoreboard back from memory.",
    role: "Lifting regular",
    hello: "Max Power. Yes, that's the name on my locker.",
    story:
      "I used to watch the record board longer than I used the weights. Even memorized the crooked little sevens.",
    friend: "Coach Atlas",
    connection:
      "Coach Atlas asked me to recite the whole board after it got scrubbed. Finally, a personal best in something.",
    pick: "events",
    tip: "Put your name on the weekly meet board. Powerlifting is my pick. I like a contest I can count.",
  },
  {
    name: "Dante",
    aside: "Did Dante count you in? Even the boxing bell gets a rehearsal.",
    role: "Boxing coach",
    hello: "One, two. You hear the rhythm in that bell?",
    story:
      "I learned timing in a tiny percussion section. My entire part was one bell at the end of the show.",
    friend: "Professor Reed",
    connection:
      "Professor Reed still has the program. Look for my name under 'miscellaneous sounds.'",
    pick: "fitness",
    tip: "Find boxing in Training. I treat the targets like notes on a page, one beat at a time.",
  },
  {
    name: "Professor Reed",
    aside: "You spoke to Professor Reed? Ask which boxing lesson ended up in the concert archive.",
    role: "Library curator",
    hello: "Pencil, bookmark, second opinion. Now we're ready.",
    story:
      "I started an archive of local concert programs. One booklet had a handwritten footnote longer than the whole performance.",
    friend: "Dante",
    connection:
      "Dante wrote that note. Twelve lines explaining the precise moment to ring one bell.",
    pick: "research",
    tip: "Pick a topic in the Peptipedia library. My favorite part is tracing a summary back to its references.",
  },
  {
    name: "Nina",
    aside: "Did Nina call it a tie? There's a very blurry photo to back that up.",
    role: "Rooftop meet host",
    hello: "I can see the whole course from up here. Almost.",
    story:
      "The first time I called a finish, two runners crossed together. I announced a tie in three languages.",
    friend: "Gus",
    connection:
      "Gus had a photo of the finish. The blur was spectacular. We framed it and kept the tie.",
    pick: "events",
    tip: "The weekly meet is my favorite part of the club. Look for the Harbor 5K on the program.",
  },
  {
    name: "Gus",
    aside: "Did Gus show you that finish line shot? I can almost make out the shoes.",
    role: "Club photographer",
    hello: "Hold it there. That light off the water is perfect.",
    story:
      "I shot my first race with a secondhand camera. Beautiful picture of the finish line, two streaks where the runners should be.",
    friend: "Nina",
    connection:
      "Nina calls it a work of abstract art. I call it a good reason to pack a spare roll.",
    pick: "shop",
    tip: "The harbor market has vintage film. I like the warm tint for shots from the roof.",
  },
];

export const contacts = neighbors.map(({ name, role }) => ({ name, role }));

// Only these IDs can leave a conversation. Raw messages never become navigation targets.
type Link = Destination | Request["target"] | "quests" | "planner" | "home";
export const destinations: Record<Link, string> = {
  festival: "Harbor Festival",
  quests: "Resident requests",
  planner: "Planner",
  contacts: "Contacts",
  records: "Field cases",
  photo: "Take photo",
  angler: "Angler log",
  home: "Harbor Loft",
  profile: "Christian Ortel",
  contact: "Contact & resume",
  work: "Experience",
  projects: "Code Studio",
  ventures: "Ventures",
  school: "Education",
  community: "Social Club",
  labs: "Motionless Labs",
  wiki: "Peptipedia",
  arcade: "Arcade",
  fishing: "Go fishing",
  regatta: "Harbor regatta",
  aquarium: "Aquarium",
  jobs: "Harbor dispatch",
  ops: "City operations",
  rush: "Harbor Rush",
  prison: "Agent World",
  lockstep: "Lockstep",
  pocketkin: "Pocketkin",
  anchorread: "AnchorRead",
  footwear: "ORTEL Footwear",
  pawprint: "Pawprint Peptides",
  stacker: "Sandwich Stacker",
  buddy: "My Interactive Buddy",
  skate: "Skate 2 Recomp",
  warhol: "Warhol.ai",
  kraken: "Kraken",
  restaurant: "Digital Restaurant",
  fitness: "Training",
  events: "Weekly meet",
  research: "Research library",
  shop: "Harbor market",
};

const guide: Record<Destination, [string, string]> = {
  festival: [
    "Eli's playing on College Lane at five. Sam needs a shipment for the crowd.",
    "Sam has the order history. Jo handles the ride, then Eli needs a signal plan.",
  ],
  fitness: [
    "At Ortel Athletics, pick a station to start a session. I like the rowing challenge.",
    "Your training records are under Fitness. Coach Atlas is the one with the pencil.",
  ],
  events: [
    "The club runs a weekly meet. Pick an event to see the challenge.",
    "The event board includes powerlifting, the Harbor 5K and cycling. A win unlocks the Podium jacket.",
  ],
  shop: [
    "The harbor market carries camera film, fishing gear and keepsakes.",
    "Look for a Tallownaise keepsake. It's a gift you can give a neighbor.",
  ],
  research: [
    "The Peptipedia library pairs plain-language summaries with their references.",
    "Professor Reed would start with the source and compare it with the summary.",
  ],
  profile: [
    "Christian Ortel built this city. He works on Learning Insights at PwC through TEKsystems and is based in Tampa.",
    "His work spans banking analytics, public data tools and ventures. Want the banking stories or the projects?",
  ],
  contact: [
    "The Post Office at South Quay has Christian's email, LinkedIn and resume.",
    "You can also find his GitHub there. For the case studies, head to Ortel Bank.",
  ],
  work: [
    "Ortel Bank on Market Street covers Learning Insights at PwC through TEKsystems, risk reporting at Citi and payments at JPMorgan Chase.",
    "Look for the plain-English SQL workflow over Snowflake at Citi and the payments reporting case at JPMorgan Chase via mThree.",
  ],
  projects: [
    "Code Studio on Market Street has Christian's projects, including a toxic releases globe and a resale price tracker.",
    "Look for the marketing analytics suite, the games sales atlas and more repositories in Code Studio.",
  ],
  ventures: [
    "Start on Founders Row with Tallownaise, Christian's beef tallow mayo venture.",
    "The other two stops are Motionless Labs and Peptipedia, across Clocktower Plaza from each other.",
  ],
  school: [
    "Suffolk on College Lane covers Christian's education and certifications.",
    "He studied Big Data & Business Analytics at Suffolk University, with a concentration in Cybersecurity.",
  ],
  community: [
    "The Social Club on College Lane has Christian's volunteering, mentoring and hackathons.",
    "Take a look at the organizations and roles there. College Lane is also home to the education stop.",
  ],
  labs: [
    "Motionless Labs is the research catalog at Clocktower Plaza. Look for batch documentation there.",
    "The other side of the plaza has Peptipedia, a reference project rather than a catalog.",
  ],
  wiki: [
    "Peptipedia is a plain-language peptide encyclopedia. It's on Clocktower Plaza.",
    "For the research catalog instead, look across the plaza at Motionless Labs.",
  ],
  arcade: [
    "The Arcade on Founders Row has three data puzzles. Buddy Lab and Skate 2 Recomp are right by the entrance.",
    "Try the median puzzle. Sort the numbers first, then look for the one in the middle.",
  ],
  pocketkin: [
    "Look for the little face on the mint Pocketkin cabinet along the left arcade wall.",
    "Take Wagyu for a walk and see what you can find along the shore.",
  ],
  lockstep: [
    "In Code Studio you can watch Blackridge Prison run in Lockstep.",
    "Pick one agent and follow the same stretch of time at two different speeds.",
  ],
  anchorread: [
    "AnchorRead is in the Suffolk reading room. It's a sample of Christian's browser extension.",
    "Try switching the word emphasis off and on as you read.",
  ],
  footwear: [
    "Look for the ORTEL Shoes screen on the right wall in Code Studio.",
    "Pick a shape and rotate it to see how the lattice changes around the heel.",
  ],
  pawprint: [
    "Pawprint Peptides is a research catalog concept. Look for it in the lab.",
    "Try comparing two listings side by side.",
  ],
  buddy: [
    "The mint cabinet on the left runs Buddy Lab, Christian’s interactive physics sandbox.",
    "Open Rooms in Buddy Lab to change the setting.",
  ],
  skate: [
    "The orange cabinet has a timing challenge and Christian’s Skate 2 Recomp project.",
    "The Windows port needs your own game files. The timing challenge runs here in the city.",
  ],
  warhol: [
    "Christian’s Warhol.ai exhibit is at the Social Club. Look for the striped sign by the entrance.",
    "It has nine WarpFusion films, two BabyTron videos and the COEVAL interview about model training.",
  ],
  fishing: [
    "Cast a line and see what bites. Your catch goes in the aquarium.",
    "Captain Sal keeps the best fishing stories. Vincent's more interested in the aquarium.",
  ],
  regatta: [
    "There's a slalom course out on the bay. Race the clock between the buoys.",
    "Cut the throttle before a tight turn. There's no trophy for scaring the dock crew.",
  ],
  aquarium: [
    "The aquarium is where you can see your catch.",
    "Vincent paints underwater portraits. I think he'd call that a sitting.",
  ],
  jobs: [
    "Take a bike or car through four gold gates in order. Start at Clocktower Plaza and finish at the post office.",
    "The route runs from Clocktower Plaza to East Pier, then Bayside Drive and South Quay. A completed run unlocks gold paint.",
  ],
  ops: [
    "City operations shows the traffic and who's out on shift.",
    "Watch the signal priorities, walking count and average speed. Rain slows the cars down.",
  ],
  rush: [
    "Harbor Rush is the city's endless runner. Ready for a round?",
    "It's the center cabinet at the Arcade on Founders Row.",
  ],
  prison: [
    "Agent World is a 3D prison simulation. Follow the agents and see what unfolds.",
    "Look for the right-hand cabinet in the Arcade. I like watching the routines.",
  ],
  stacker: [
    "Wagyu's Sandwich Stacker is about catching and stacking ingredients.",
    "It's the left cabinet at the Arcade. Barry has strong opinions about sandwich structure.",
  ],
  kraken: [
    "Kraken is a 3D studio for cold plunges and saunas. Take a look around.",
    "It's also featured in Projects. For a different storefront, try Digital Restaurant.",
  ],
  restaurant: [
    "Digital Restaurant is the Griddlewild storefront concept. Hungry yet?",
    "Look for Griddlewild among the project demos. Kraken is another storefront to explore.",
  ],
};

const topics = [
  "invitation",
  "requests",
  "story",
  "friend",
  "otherSide",
  "neighbor",
  "shift",
  "quest",
  "weather",
  "offline",
  "hello",
  "help",
  "unknown",
  "bond",
  "advice",
  "choice",
  "outcome",
  "secret",
  "recall",
  "race",
] as const;
type Topic = Destination | (typeof topics)[number];

const milestones = [
  "story",
  "friend",
  "otherSide",
  "shift",
  "pick",
  "choice",
  "outcome",
  "secret",
  "catch",
  "delivery",
  "win",
] as const;
type Milestone = (typeof milestones)[number];

// Keep only game facts and conversation cues, never the text a visitor entered.
export type Memory = {
  turns: number;
  topic: Topic;
  fish: number;
  delivered: boolean;
  heardStory: boolean;
  metFriend: boolean;
  milestones?: Milestone[];
  choice?: 1 | 2;
  interest?: Destination;
};

export function restoreMemory(value: string | null): Memory | undefined {
  if (!value) return;
  try {
    const data = JSON.parse(value);
    if (
      data &&
      Number.isSafeInteger(data.turns) &&
      data.turns > 0 &&
      typeof data.topic === "string" &&
      (Object.hasOwn(guide, data.topic) || topics.some((t) => t === data.topic)) &&
      Number.isSafeInteger(data.fish) &&
      data.fish >= 0 &&
      typeof data.delivered === "boolean" &&
      typeof data.heardStory === "boolean" &&
      typeof data.metFriend === "boolean"
    ) {
      const { turns, topic, fish, delivered, heardStory, metFriend } = data;
      const earned = milestones.filter(
        (id) =>
          (id === "story" && heardStory) ||
          (id === "friend" && metFriend) ||
          (Array.isArray(data.milestones) && data.milestones.includes(id)),
      );
      const choice = data.choice === 1 || data.choice === 2 ? data.choice : undefined;
      const interest =
        typeof data.interest === "string" && isDestination(data.interest)
          ? data.interest
          : isDestination(topic)
            ? topic
            : undefined;
      return {
        turns,
        topic,
        fish,
        delivered,
        heardStory,
        metFriend,
        milestones: earned,
        choice,
        interest,
      };
    }
  } catch {
    // Corrupt or unavailable storage should never keep a visitor out of a chat.
  }
}

export type Reply = {
  text: string;
  links: Link[];
  prompts: string[];
  contact?: string;
  claim?: string;
  appointment?: { key: string; label: string };
  reward?: string;
};

function resident(name: string): Resident {
  const person = neighbors.find((p) => p.name.toLowerCase() === name.trim().toLowerCase());
  return (
    person ?? {
      name,
      role: "Resident",
      aside: "",
      hello: "Nice to meet you in Harbor Square.",
      story: "I came for a short walk around the quay. I'm still here.",
      friend: "Captain Sal",
      connection: "Captain Sal knows every inch of this harbor.",
      pick: "profile",
      tip: "City Hall is a good place to start. That's where you'll find Christian's introduction.",
    }
  );
}

function isDestination(topic: Topic): topic is Destination {
  return Object.hasOwn(guide, topic);
}

function sharedNews(p: Resident, context: CityContext) {
  const choice = settledChoice(context.social?.claims ?? [], p.name);
  const story = personalStory(p.name);
  if (choice && story) return p.name + ' sent me a note: "' + story[choice][1] + '"';
  if ((context.social?.relations[p.name] ?? 0) >= 5)
    return p.name + " says you're a friend. That counts for something here.";
  return "";
}

function invitation(p: Resident, context: CityContext, level: number): Reply {
  const prompts = ["Our friendship", "Your request", "Harbor Festival"];
  if (level < 5)
    return {
      text: "Let's get to know each other first. I invite friends along at level 5.",
      links: ["quests"],
      prompts: ["Your story", "Your friends", "Your schedule"],
    };
  const { meeting } = residentSchedule(p.name, context.hour, context.rain, context.event);
  if (meeting) {
    const [at, title, , key] = meeting;
    return {
      text: "I saved you a spot. " + title + " at " + clockLabel(at) + ". Coming along?",
      appointment: { key, label: "Meet at " + clockLabel(at) },
      links: ["planner"],
      prompts,
    };
  }
  const target = ["Eli", "Kai", "Sam", "Jo", "Mina"].includes(p.name) ? "festival" : p.pick;
  return {
    text:
      target === "festival"
        ? "Come join us on College Lane. I'll introduce you to the festival crew."
        : "Come along to my favorite stop. " + p.tip,
    links: [target],
    contact: p.friend,
    prompts,
  };
}

function requestReply(context: CityContext): Reply {
  const request = context.social?.request;
  const prompts = ["Harbor Festival", "Invitation", "Your story"];
  if (request) {
    const fishing = !request.ready && request.target === "angler";
    return {
      text:
        request.description +
        (request.ready
          ? " All set. Your reward is ready."
          : fishing
            ? " " + fishingClue(context, request.key === "sal:rare" ? "rare catch" : "pier clue")
            : " Come back for " + request.coins + " coins."),
      claim: request.ready ? request.key : undefined,
      links: request.ready ? ["quests"] : [request.target, "quests"],
      reward: fishing ? request.coins + " coins on return" : undefined,
      prompts: fishing ? ["Boat clue", "Sonar", "Your story"] : prompts,
    };
  }
  if (context.name === "Captain Sal" && context.social?.claims.includes("sal:rare"))
    return {
      text: "Skipper 3/3 complete. That reef aquarium belongs in your loft.",
      links: ["home", "angler"],
      prompts,
    };
  return {
    text: context.social?.claims.includes("quest:" + context.name)
      ? "You already took care of my request. Thanks for pitching in!"
      : "Sam and the festival crew could use a hand. The neighbors have requests too.",
    links: ["quests", "festival"],
    prompts,
  };
}

function nextStep({ fish, delivered }: CityContext) {
  return fish < 1 ? "fishing" : !delivered ? "jobs" : "aquarium";
}

function options(p: Resident, context: CityContext, memory?: Memory) {
  const story = !memory?.heardStory
    ? "Your story"
    : !memory.metFriend
      ? "About " + p.friend
      : !memory.choice
        ? "Need advice?"
        : !memory.milestones?.includes("outcome")
          ? "How did it go?"
          : canConfide(context, memory)
            ? "Between us"
            : "Remember me?";
  const task = context.social?.request
    ? "Your request"
    : context.fish && context.delivered
      ? "My progress"
      : "Any quests?";
  return [story, memory?.milestones?.includes("shift") ? "Your pick" : "Your schedule", task];
}

function canConfide(context: CityContext, memory: Memory) {
  const level = context.memory?.level ?? memory.milestones?.length ?? 0;
  return level >= 5 && memory.choice !== undefined && memory.milestones?.includes("outcome");
}

function recall(p: Resident, memory?: Memory) {
  const story = personalStory(p.name);
  const notes: string[] = [];
  if (story && memory?.choice) notes.push('You said "' + story[memory.choice][0] + '."');
  if (memory?.heardStory && memory.metFriend)
    notes.push("We talked about my history with " + p.friend + ".");
  else if (memory?.metFriend) notes.push("I told you about " + p.friend + ".");
  else if (memory?.heardStory) notes.push("You asked how I got my start.");
  if (memory?.interest) notes.push("We talked about " + destinations[memory.interest] + ".");
  if (memory?.milestones?.includes("delivery")) notes.push("You finished the harbor route.");
  if (memory?.milestones?.includes("catch")) notes.push("You landed a catch.");
  if (memory?.milestones?.includes("win")) notes.push("You won a meet.");
  if (memory?.milestones?.includes("shift")) notes.push("You asked about my shift.");
  return (
    notes.slice(0, 3).join(" ") ||
    (memory ? "We've said hello. Let's trade stories." : "This is our first chat here.")
  );
}

function salutation(hour: number) {
  return hour < 5 ? "Up late?" : hour < 12 ? "Morning!" : hour < 18 ? "Afternoon!" : "Evening!";
}

function catchNote(context: CityContext) {
  const last = context.memory;
  return last?.catchName
    ? last.catchName + (last.length > 0 ? " at " + last.length + " cm" : "")
    : "";
}

function equipped(context: CityContext) {
  return (
    context.memory?.gear
      .map((id) => goods.find((item) => item.id === id)?.label ?? id)
      .filter(Boolean)
      .join(", ") ?? ""
  );
}

function recognition(context: CityContext, p: Resident) {
  const record = context.memory;
  if (!record) return "";
  const fish = catchNote(context);
  if (fish && p.name === "Captain Sal") return fish + "! That's the one for the logbook.";
  if (fish && p.name === "Vincent") return "Your " + fish + " deserves a portrait.";
  if (record.wins > 0 && (p.pick === "events" || p.pick === "fitness"))
    return (
      record.wins +
      (record.wins === 1 ? " meet win" : " meet wins") +
      " on the board. I remember that score."
    );
  if (p.pick === "shop" && record.gear.length) return "I see your kit: " + equipped(context) + ".";
  return record.level >= 5
    ? "There's a familiar face! I saved you a place."
    : record.level >= 2
      ? "Good to see you again."
      : "";
}

function recentReaction(context: CityContext, p: Resident, memory?: Memory) {
  // Legacy saves can still confirm a first delivery since this resident's last chat.
  const recent =
    context.recent ??
    (memory?.delivered === false && context.delivered ? { kind: "delivery" as const } : undefined);
  if (!recent) return "";
  switch (recent.kind) {
    case "delivery": {
      if (!context.delivered) return "";
      const cargo = recent.shipment
        ? recent.shipment + " festival jars"
        : "the Tallownaise shipment";
      switch (p.name) {
        case "Jo":
          return "I crossed " + cargo + " off the manifest. Four gates, right down to South Quay!";
        case "Sam":
          return "You got " + cargo + " here! I can finally put the sandwiches back on the menu.";
        case "Luca":
          return (
            "You got " +
            cargo +
            " through all four gates. Next time I'm pacing you down Bayside Drive."
          );
        case "Eli":
          return "You delivered " + cargo + "! Four gates in four beats. That's a chorus.";
        default:
          return (
            "I heard you delivered " + cargo + ". That last stretch into South Quay is a tight one."
          );
      }
    }
    case "visit":
      if (recent.room === "community" && p.name === "Eli")
        return "You stopped by the Social Club! For a set without my singing, try the WarpFusion films by the striped sign.";
      if (recent.room === "ventures" && p.name === "Sam")
        return "You saw my counter at Tallownaise. How many jars would you stock for the festival after four days of orders?";
      if (recent.room === "arcade" && p.name === "Nico")
        return "You made it to the Arcade! I practice on Harbor Rush between finals. Can you beat my opening run?";
      if (recent.room === "work" && p.name === "Ava")
        return "You were at Ortel Bank! I still check the till for dance tokens. Did you find the Citi reporting case?";
      return visitNotes[recent.room];
    case "conversation": {
      const previous = neighbors.find((other) => other.name === recent.name);
      if (!previous || p === previous) return "";
      if (recent.topic === "fishing" && context.social?.request?.target !== "angler")
        return (
          "Talking fishing with " +
          previous.name +
          "? " +
          fishingClue(context, previous.name === "Captain Sal" ? "pier clue" : "boat clue")
        );
      if (recent.topic === "jobs")
        return (
          "Talking deliveries with " +
          previous.name +
          "? Keep the gates in order: Clocktower Plaza, East Pier, Bayside Drive, South Quay."
        );
      if (recent.topic === "festival")
        return (
          "You talked festival plans with " +
          previous.name +
          "? The orders at Tallownaise and the crowd on College Lane are two different counts."
        );
      if (previous.name === p.friend) return "You spoke to " + previous.name + "? " + p.connection;
      return previous.aside;
    }
  }
}

export function opening(context: CityContext, memory?: Memory): Reply {
  const p = resident(context.name);
  const reaction = recentReaction(context, p, memory);
  const reply = greeting(context, p, reaction, memory);
  if (reaction) reply.text = reaction + "\n\n" + reply.text;
  if (["Captain Sal", "Vincent", "Barry"].includes(p.name)) {
    const slot = reply.prompts.findIndex(
      (prompt) => prompt === "Your schedule" || prompt === "About " + p.friend,
    );
    if (slot >= 0) reply.prompts[slot] = p.name === "Barry" ? "Pier clue" : "Fishing clue";
  }
  if (!context.social) return reply;
  const { request } = context.social;
  const invited = (context.memory?.level ?? 0) >= 5;
  if (request?.ready && !reply.claim && !reply.prompts.includes("Your request"))
    reply.prompts[2] = "Your request";
  else if (invited && !reply.prompts.includes("Invitation")) {
    const index = reply.prompts.findIndex(
      (prompt) => prompt === "Your schedule" || prompt === "Your pick",
    );
    if (index !== -1) reply.prompts[index] = "Invitation";
  }
  return reply;
}

function greeting(context: CityContext, p: Resident, reaction: string, memory?: Memory): Reply {
  const prompts = options(p, context, memory);
  const news = sharedNews(resident(p.friend), context);
  const festival = ["Eli", "Sam", "Kai", "Jo", "Mina"].includes(p.name);
  if (
    p.name === "Captain Sal" &&
    context.social &&
    (!memory?.choice || memory.milestones?.includes("outcome"))
  ) {
    const request = requestReply(context);
    return {
      ...request,
      text: [recognition(context, p) || (reaction ? "" : p.hello), request.text]
        .filter(Boolean)
        .join("\n\n"),
      prompts: [
        prompts[0],
        (context.memory?.level ?? 0) >= 5 ? "Invitation" : "Your schedule",
        "Your request",
      ],
    };
  }
  if (!memory) {
    const tip =
      p.pick === "jobs" && context.delivered
        ? "That gold paint tells me you've finished a delivery. Up for a rematch?"
        : p.tip;
    return {
      text: reaction
        ? news || tip
        : (recognition(context, p) || salutation(context.hour)) +
          " " +
          p.hello +
          "\n\n" +
          (news || tip),
      links: festival && context.social ? [p.pick, "festival"] : [p.pick],
      prompts: [
        "Your story",
        "About " + p.friend,
        context.social?.request ? "Your request" : "Your schedule",
      ],
    };
  }
  if (
    context.delivered &&
    !memory.delivered &&
    (!context.recent || context.recent.kind === "delivery")
  )
    return {
      text:
        "Gold paint unlocked. " +
        (context.fish ? "That makes both harbor challenges." : "How about a little fishing now?"),
      links: [nextStep(context)],
      prompts,
    };
  if (context.fish > memory.fish)
    return {
      text:
        "You're back with " +
        (catchNote(context) || (memory.fish ? "a bigger collection" : "your first catch")) +
        "! Let's see the aquarium.",
      links: ["aquarium"],
      prompts,
    };
  const story = personalStory(p.name);
  if (story && memory.choice && !memory.milestones?.includes("outcome"))
    return {
      text: 'I took your advice: "' + story[memory.choice][0] + '." Want to hear what happened?',
      links: [],
      prompts: ["How did it go?", "Your schedule", "Your pick"],
    };
  if (story && memory.heardStory && memory.metFriend && !memory.choice)
    return {
      text: "You know the story with " + p.friend + ". I could use your advice.\n\n" + story[0],
      links: [],
      prompts: [story[1][0], story[2][0], "Your schedule"],
    };
  if (story && canConfide(context, memory) && !memory.milestones?.includes("secret"))
    return {
      text: "You kept asking how it turned out. There's one part I haven't told you.",
      links: [],
      prompts: ["Between us", "Your schedule", "Your pick"],
    };
  const topic = memory.topic;
  if (isDestination(topic))
    return {
      text:
        (recognition(context, p) || "Welcome back!") +
        " We were talking about " +
        destinations[topic] +
        ". Want to pick up there?",
      links: [topic],
      prompts: ["Tell me more", prompts[0], prompts[2]],
    };
  if (topic === "story" || topic === "friend")
    return {
      text: "Good to see you again. There's more to that story with " + p.friend + ".",
      links: [],
      prompts: ["Tell me more", "Your pick", prompts[2]],
    };
  return {
    text:
      (recognition(context, p) || "Welcome back!") +
      " " +
      (memory.choice ? recall(p, memory) : p.hello),
    links: [p.pick],
    prompts,
  };
}

function clean(input: string) {
  return input
    .slice(0, 240)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f'\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Specific requests win over generic ones ("AI projects", "bank job", "fish tank").
const requests: [Topic, RegExp][] = [
  ["pocketkin", /\b(pocketkin|tam[ao]gotchi|virtual pet)\b/],
  ["lockstep", /\b(lockstep|blackridge|prison ai|ai prison)\b/],
  ["anchorread", /\b(anchor ?read|reading ruler)\b/],
  ["footwear", /\b(footwear|shoes?|sneakers?)\b/],
  ["pawprint", /\b(pawprint|peptides for pets)\b/],
  ["festival", /\b(festival|festival shipment|pennant)\b/],
  ["invitation", /\b(invite|invites|invitations?|hang out|meet up)\b/],
  ["requests", /\b(requests?|rewards?|skipper|claim|quest board)\b/],
  ["recall", /\b(remember|last time|met before|our memories|what did we talk about)\b/],
  ["advice", /\b(need advice|my advice|your dilemma|can i help you)\b/],
  [
    "outcome",
    /\b(how did it go|what happened after|did it work|how did that turn out|the outcome)\b/,
  ],
  ["secret", /\b(between us|tell me a secret|your secret|in confidence)\b/],
  [
    "shift",
    /\b(schedule|routine|appointments?|plans today|off duty|where can i find you|when (are you|do you)|your hours|your plans|your shift)\b/,
  ],
  ["race", /\b(street race|harbor race|race day|road race|race track)\b/],
  [
    "bond",
    /\b(friendship|relation level|our relationship|how close are we|are we friends|how well do you know me)\b/,
  ],
  [
    "events",
    /\b(weekly meet|events?|tournaments?|wins?|medals?|compete|competitions?|meet results|5k|races?)\b/,
  ],
  [
    "shop",
    /\b(equipped|wearing|gear|outfit|jacket|inventory|shop|stores?|market|gifts?|kit|vintage film|keepsake)\b/,
  ],
  [
    "fitness",
    /\b(fitness|gym|train(ing)?|athletics|boxing|workouts?|weights|rowing|exercises?|squats?|bench press|pull ups)\b/,
  ],
  ["research", /\b(research library|library|sources?|research quiz|references?)\b|^research$/],
  ["aquarium", /\b(last catch|what did i catch|how (big|long) was|catch record)\b/],
  [
    "offline",
    /\b(are you (an? )?(real|human|ai|bot|robot|chatbot)|real (ai|person)|generative ai|chatgpt|scripted|offline|how do you (work|reply)|privacy|store my|save my)\b/,
  ],
  [
    "contact",
    /\b(contact|hire|hiring|recruit|reach (him|christian|out)|resume|cv|email|e mail|linkedin|post office|available for work)\b/,
  ],
  [
    "aquarium",
    /\b(aquariums?|fish (tank|collection)|my (fish|catch|catches)|caught|how many fish)\b/,
  ],
  ["regatta", /\b(regatta|boat rac(e|ing)|slalom|buoys?)\b/],
  [
    "fishing",
    /\b(fish|fishing|angler|bait|reel|rod|cast|catch|angling|sharks?|lionfish|sailfish|tang|bream|snapper|moon lantern|whats biting)\b/,
  ],
  [
    "jobs",
    /\b(deliver(y|ies|ed)?|dispatch|cargo|courier|gold (paint|gates?)|shipment|manifest|parcel|checkpoints?)\b/,
  ],
  ["rush", /\b(rush|runner|running game)\b/],
  ["prison", /\b(prison|agent world|agents|jail)\b/],
  ["warhol", /\b(warhol|warpfusion|gallery|babytron|onigiri|lora|ai art)\b/],
  ["buddy", /\b(buddy|buddy lab|interactive buddy)\b/],
  ["skate", /\b(skate|skateboarding|recomp)\b/],
  ["stacker", /\b(stacker|stacking|sandwich(es)?|wagyu)\b/],
  ["kraken", /\b(kraken|cold plunge|sauna)\b/],
  ["restaurant", /\b(restaurant|griddlewild|diner|menu)\b/],
  ["labs", /\b(motionless( labs?)?|labs|batch documentation)\b/],
  ["wiki", /\b(peptipedia|peptide(s| wiki)?|encyclopedia)\b/],
  ["ventures", /\b(ventures?|businesses|founder|startups?|tallow(naise)?|mayo(nnaise)?)\b/],
  ["community", /\b(volunteer(ing)?|mentoring|community|social club|hackathons?)\b/],
  ["work", /\b(case stud(y|ies)|bank job)\b/],
  [
    "school",
    /\b(education|school|college|suffolk|degree|study|studied|university|certifications?|qualifications?)\b/,
  ],
  [
    "projects",
    /\b(projects?|portfolio|code studio|repo(s|sitories|sitory)?|github|toxin ?map|pfas|globe|tracker|atlas|marketing|open source|what (has he|has christian|did he|did christian) (build|built|make|made))\b/,
  ],
  [
    "work",
    /\b(experience|career|bank(ing)?|pwc|teksystems|learning insights|alteryx|citi|jpmorgan|jp morgan|chase|sql|snowflake|python|payments?|reporting|analytics|skills?|compliance|ai|data analyst|rag|tableau)\b/,
  ],
  [
    "profile",
    /\b(christian(s)?|ortel|city hall|about (him|the owner)|who (made|built|created|designed)|owner|bio(graphy)?)\b/,
  ],
  ["arcade", /\b(arcade|games?|play|puzzles?|badges?|coins?)\b/],
  ["weather", /\b(weather|rain(y|ing|s)?|sun(ny)?|forecast|time|clock|night|daylight|umbrella)\b/],
  ["ops", /\b(ops|operations|traffic|signals?|residents|simulation|cars?|bikes?|pedestrians?)\b/],
  [
    "shift",
    /\b(your (work|job|shift|role|day)|on duty|where are you|what (are you|re you|do you) (doing|do|up to|working on)|whats up|how are you|hows (it|your day)|working|right now)\b/,
  ],
  ["work", /\b(his work|work history|work|jobs? history)\b/],
  ["jobs", /\bjobs?\b/],
  [
    "quest",
    /\b(quests?|missions?|tasks?|progress|errands?|challenges?|adventure|bored|something to do|anything to do|what (can|should) i do|whats next|next step|need (any )?help)\b/,
  ],
  [
    "friend",
    /\b(friends?|relationships?|neighbors?|neighbours?|gossip|who do you know|bestie|buddy|close to|rumou?rs?)\b/,
  ],
  [
    "story",
    /\b(your (story|name|history|past|life|background)|about (you|yourself)|who are you|what brought you|grew up|backstory|stories|story|history|secret|fun fact|introduce yourself|tell me a joke)\b/,
  ],
  ["help", /\b(help|what can (you|i ask)|options|topics|lost|where (to|do i start))\b/],
];

function subject(input: string, p: Resident, last?: Topic): Topic {
  if (
    /^(yes|yep|sure|ok(ay)?|go on|then what|and then|what happened next|their side|more|tell me more|how|why|where|show me|please do|lets go|how do i do that)( please)?$/.test(
      input,
    )
  ) {
    if (last === "story") return "friend";
    if (last === "friend") return "otherSide";
    if (last === "otherSide") return p.pick;
    if (last && (isDestination(last) || last === "quest")) return last;
    return "story";
  }
  if (input === "ai") return "offline";
  const match = requests.find(([, pattern]) => pattern.test(input));
  if (match?.[0] !== "aquarium" && habitatQuestion(input)) return "fishing";
  if (match) return match[0];
  if (
    /\b(your pick|suggest(ion)?s?|recommend(ations?)?|favorite|favourite|tips?|where should i go|surprise me|local pick|best spot|you like)\b/.test(
      input,
    )
  )
    return p.pick;
  if (/\b(hello|hi|hey|hiya|howdy|good (morning|evening|afternoon)|yo)\b/.test(input))
    return "hello";
  return "unknown";
}

function challenge(context: CityContext, more: boolean): Reply {
  const prompts = ["Your pick", "Your story", "City operations"];
  if (context.fish && context.delivered)
    return {
      text: "Harbor double: 2 of 2! A catch for the aquarium and a delivery for the post office. Fancy a victory lap in Harbor Rush?",
      links: ["rush", "aquarium"],
      prompts,
    };
  const next = nextStep(context);
  const status = context.fish
    ? "A catch in the aquarium. One stop left: make a harbor delivery."
    : context.delivered
      ? "Delivery done. Now land a fish for the aquarium."
      : "Two things to do: land a fish and make a harbor delivery. Either order counts.";
  return {
    text: more
      ? guide[next][next === "jobs" ? 1 : 0]
      : "Harbor double: " + Number(!!context.fish || context.delivered) + " of 2. " + status,
    links: !context.fish && !context.delivered ? ["fishing", "jobs"] : [next],
    prompts: [next === "jobs" ? "Delivery route" : "Fishing", "Your pick", "Your story"],
  };
}

function recommendation(
  p: Resident,
  context: CityContext,
  target: Destination,
  more: boolean,
  input: string,
): Reply {
  let text = !more && target === p.pick ? p.tip : guide[target][Number(more)];
  const links = [target];
  let prompts = ["Tell me more", "Your story", "Any quests?"];
  if (target === "festival") {
    const f = context.social?.festival;
    if (f && f.stage !== "plan")
      text = {
        deliver: "Jo has " + f.shipment + " jars ready. Ride the four checkpoints to deliver them.",
        compare: "The band is on. Compare signal plans in the City Hall policy lab.",
        review: "Pick a signal plan and check the tally. We've sold " + f.sold + " jars.",
        done:
          "The pennant is yours! Final count: " + f.sold + " jars and " + f.tickets + " tickets.",
      }[f.stage];
    prompts = ["About Eli", "About Sam", "Your request"];
  } else if (target === "fishing") {
    text = fishingClue(context, input);
    if (more && input === "tell me more")
      text += " Wait for the bite and ease off the reel when tension climbs.";
    const needsRod =
      context.memory && !context.memory.gear.some((id) => id === "rod" || id === "carbon");
    if (needsRod) text += " Equip a rod or pick up the free one at East Marina.";
    const clues = ["Pier clue", "Boat clue", "Sonar"].filter((prompt) => clean(prompt) !== input);
    if (clues.length < 3) clues.push(context.social?.request ? "Your request" : "My fish tank");
    return { text, links: ["fishing", needsRod ? "angler" : "aquarium"], prompts: clues };
  } else if (target === "aquarium") {
    const count = context.fish;
    text += catchNote(context)
      ? " Last catch: " + catchNote(context) + "."
      : count
        ? " Your tally: " + count + (count === 1 ? " catch." : " catches.")
        : " No catches yet. There's a first for everything.";
    links.push("fishing");
    prompts = ["My progress", "Fishing clue", "About Sal"];
  } else if (target === "shop") {
    if (context.memory)
      text += equipped(context)
        ? " You've equipped: " + equipped(context) + "."
        : " No gear equipped right now.";
    prompts = ["My wins", "Fishing", "Your story"];
  } else if (target === "fitness" || target === "events") {
    const wins = context.memory?.wins;
    if (wins !== undefined)
      text += " You've logged " + wins + (wins === 1 ? " meet win." : " meet wins.");
    prompts = [target === "events" ? "Training" : "Weekly meet", "My gear", "Your story"];
  } else if (target === "jobs") {
    if (context.delivered)
      text = "You've earned the gold paint already. Another run? " + guide.jobs[1];
    prompts = ["My progress", "About Jo", "Your story"];
  } else if (
    target === "profile" ||
    target === "contact" ||
    target === "work" ||
    target === "projects"
  ) {
    prompts =
      target === "work"
        ? ["Tell me more", "Projects", "Contact"]
        : [
            "Experience",
            target === "projects" ? "Ventures" : "Projects",
            target === "contact" ? "Education" : "Contact",
          ];
  } else if (target === "arcade") prompts = ["Harbor Rush", "Agent World", "Stacker"];
  else if (target === "ventures") prompts = ["Motionless Labs", "Peptipedia", "Restaurant"];
  else if (target === "labs" || target === "wiki")
    prompts = ["Ventures", target === "labs" ? "Peptipedia" : "Motionless Labs", "Projects"];
  else if (more) prompts = ["Your story", "Any quests?", "Projects"];
  return { text, links, prompts };
}

export function converse(
  context: CityContext,
  message: string,
  memory?: Memory,
): { reply: Reply; memory: Memory; engage?: Milestone } {
  const p = resident(context.name);
  const input = clean(message);
  const last = memory?.topic;
  const prompts = options(p, context, memory);
  const personal = ["Your story", "Your pick", "Any quests?"];
  const friend = resident(p.friend);
  const story = personalStory(p.name);
  const ready = memory?.heardStory && memory.metFriend;
  const earned = memory?.milestones ?? [];
  let choice = memory?.choice;
  const who = input.match(
    /^(?:.*\b(?:about|know|met|who is|whos|and|friends with) )?((?:(?:captain|professor|coach) )?[a-z]+(?: power)?)(?: please)?$/,
  )?.[1];
  const mentioned = who
    ? neighbors.find(
        (other) =>
          other.name.toLowerCase() ===
          (who === "sal"
            ? "captain sal"
            : who === "atlas"
              ? "coach atlas"
              : who === "reed"
                ? "professor reed"
                : who),
      )
    : undefined;
  let topic = mentioned
    ? mentioned === p
      ? "story"
      : mentioned === friend
        ? "friend"
        : "neighbor"
    : subject(input, p, last);
  if (story && ready) {
    const answer = input === clean(story[1][0]) ? 1 : input === clean(story[2][0]) ? 2 : undefined;
    if (answer) {
      topic = choice ? "recall" : "choice";
      choice ??= answer;
    }
  }
  if (story && choice && /^(yes|go on|tell me more)$/.test(input) && !earned.includes("outcome"))
    topic = "outcome";
  if (context.event === "race" && /^(race|race day|the race)$/.test(input)) topic = "race";
  let reply: Reply;
  let progress: Milestone | undefined;
  if (topic === "choice" && choice && story) {
    reply = {
      text: 'Settled, then. "' + story[choice][0] + ".\" I'll let you know how it goes.",
      links: [],
      prompts: ["How did it go?", "Your schedule", "Your pick"],
    };
    progress = "choice";
  } else if (isDestination(topic)) {
    reply = recommendation(p, context, topic, topic === last, input);
    if (topic === p.pick) progress = "pick";
    if ((topic === "fishing" || topic === "aquarium") && context.fish > 0) progress = "catch";
    if (topic === "jobs" && context.delivered) progress = "delivery";
    if (topic === "events" && context.memory?.wins) progress = "win";
  } else {
    switch (topic) {
      case "requests":
        reply = requestReply(context);
        break;
      case "invitation":
        reply = invitation(p, context, context.memory?.level ?? earned.length);
        break;
      case "recall":
        reply = {
          text: recall(p, memory),
          links: memory?.interest ? [memory.interest] : [],
          prompts: [
            prompts[0] === "Remember me?" ? "Our friendship" : prompts[0],
            "Your schedule",
            "Your pick",
          ],
        };
        break;
      case "outcome":
      case "advice":
        if (story && choice) {
          reply = {
            text: story[choice][1],
            links: p.name === "Eli" ? ["festival"] : [],
            contact: p.friend,
            prompts: ["Between us", "Invitation", "Your schedule"],
            reward:
              context.social && !settledChoice(context.social.claims, p.name)
                ? choice === 1
                  ? "+1 charisma"
                  : "+2 coins"
                : undefined,
          };
          progress = "outcome";
        } else if (story && ready) {
          reply = {
            text: story[0],
            links: [],
            prompts: [story[1][0], story[2][0], "Your schedule"],
          };
        } else {
          reply = {
            text: "First, there's a story you should hear about me and " + p.friend + ".",
            links: [],
            prompts: ["Your story", "About " + p.friend, "Your schedule"],
          };
        }
        break;
      case "secret":
        if (story && memory && canConfide(context, memory)) {
          reply = {
            text: story[3],
            links: [],
            prompts: ["Remember me?", "Your schedule", "Your pick"],
          };
          progress = "secret";
        } else {
          reply = {
            text: "Ask me again once we're friends. I don't usually tell that part.",
            links: [],
            prompts: [prompts[0], "Your schedule", "Your pick"],
          };
        }
        break;
      case "race":
        reply = {
          text:
            context.event === "race"
              ? (p.name === "Noor"
                  ? "Listen for the gear change."
                  : p.name === "Gus"
                    ? "I brought two rolls of film."
                    : "Hear the crowd?") +
                " It's Harbor Race Day. The checkered line is down at South Quay." +
                (context.rain ? " Wet roads today." : "")
              : context.memory?.raceMs
                ? "I saw your time on the club board: " +
                  (context.memory.raceMs / 1000).toFixed(2) +
                  " seconds. That last turn into South Quay is a tough one."
                : "The harbor circuit runs past South Quay. The club also has its own weekly meet.",
          links: ["events"],
          prompts: ["Your schedule", "Weekly meet", "Your story"],
        };
        break;
      case "bond": {
        const level = context.memory?.level ?? earned.length;
        reply = {
          text:
            relationship(level) +
            " (level " +
            level +
            "). " +
            recall(p, memory) +
            (level < 5
              ? " Invitations open at level 5."
              : level < 9
                ? " We're " + (9 - level) + " away from Confidant."
                : " I trust you with the whole story."),
          links: context.memory ? ["quests", "festival"] : [],
          prompts: [prompts[0], level >= 5 ? "Invitation" : "Your schedule", "Your request"],
        };
        break;
      }
      case "story":
        progress = "story";
        reply = {
          text: "I'm " + p.name + ", " + p.role.toLowerCase() + ". " + p.story,
          links: [],
          prompts: [
            "About " + p.friend,
            memory?.metFriend ? "Need advice?" : "Your pick",
            "Your schedule",
          ],
        };
        break;
      case "friend":
        progress = "friend";
        reply = {
          text: [p.connection, sharedNews(friend, context)].filter(Boolean).join("\n\n"),
          contact: p.friend,
          links: [],
          prompts: ["Their side", memory?.heardStory ? "Need advice?" : "Your story", "Your pick"],
        };
        break;
      case "otherSide":
        progress = "otherSide";
        reply = {
          text:
            friend.name +
            ", the " +
            friend.role.toLowerCase() +
            ', puts it like this: "' +
            (friend.friend === p.name ? friend.connection : friend.story) +
            '"',
          links: [friend.pick],
          contact: p.friend,
          prompts: [ready ? "Need advice?" : "Your story", "Your pick", "Your schedule"],
        };
        break;
      case "neighbor": {
        const other = mentioned ?? friend;
        reply = {
          text:
            other.name +
            " is our " +
            other.role.toLowerCase() +
            ". Their pick? " +
            destinations[other.pick] +
            ". " +
            sharedNews(other, context),
          contact: other.name,
          links: [other.pick],
          prompts: ["Your friends", "Your pick", "Any quests?"],
        };
        break;
      }
      case "shift": {
        if (!/^(hi |hey |hello )?(whats up|how are you|hows it going|hows it)$/.test(input))
          progress = "shift";
        const { action, start, end, place, next, room, meeting } = residentSchedule(
          p.name,
          context.hour,
          context.rain,
          context.event,
        );
        const current =
          context.action.trim() && context.action !== "Around the harbor"
            ? context.action.trim()
            : action;
        const booking = meeting
          ? " " + meeting[1] + " starts at " + clockLabel(meeting[0]) + "."
          : "";
        reply = {
          text:
            current +
            ". " +
            (current === action ? "" : "On my list: " + action + ". ") +
            "\n\n" +
            place +
            ", " +
            clockLabel(start) +
            " to " +
            clockLabel(end) +
            "." +
            (booking || " " + next + "."),
          links: room ? [room, "ops"] : ["ops"],
          prompts: [prompts[0], context.event === "race" ? "Race day" : "Your pick", "Weather"],
        };
        break;
      }
      case "weather": {
        const night = isNight(context.hour);
        reply = {
          text:
            "It's " +
            clockLabel(context.hour) +
            " in Ortel City. " +
            (context.rain
              ? "Rain on the quay. Traffic's moving a little slower."
              : night
                ? "Dry and dark. Good time to see who's on the night shift."
                : "Dry out by the harbor. I'd take a walk along the water."),
          links: [context.rain ? "arcade" : night ? "ops" : "fishing"],
          prompts,
        };
        break;
      }
      case "quest":
        if (context.social && input !== "my progress") {
          reply = requestReply(context);
          reply.prompts[2] = "My progress";
          break;
        }
        if (context.delivered && (!memory?.delivered || !context.fish)) progress = "delivery";
        else if (context.fish && (!memory?.fish || !context.delivered)) progress = "catch";
        reply = challenge(
          context,
          last === "quest" &&
            !!memory &&
            memory.fish === context.fish &&
            memory.delivered === context.delivered &&
            input !== "my progress",
        );
        break;
      case "offline":
        reply = {
          text: "I'm a fictional resident. My replies are written in advance and matched to your words and the city, not generated by live AI. I remember topics on this device, not your messages.",
          links: [],
          prompts,
        };
        break;
      case "hello":
        reply = {
          text: salutation(context.hour) + " " + (last === "hello" ? p.tip : p.hello),
          links: last === "hello" ? [p.pick] : [],
          prompts,
        };
        break;
      case "help":
        reply = {
          text: "I know the neighbors, the harbor challenges and Christian's portfolio. Which sounds good?",
          links: [],
          prompts: ["Your friends", "Any quests?", "Projects"],
        };
        break;
      default: {
        let text =
          last === "unknown"
            ? "I'm better with local questions. How about Christian's projects or the harbor?"
            : "I don't know that one. I could tell you about " +
              p.friend +
              " or share my favorite stop.";
        if (/\b(bye|goodbye|later|thanks|thank you|cheers)\b/.test(input)) {
          text =
            "Any time. " + (context.rain ? "Stay dry out there!" : "See you around the square!");
        } else if (/\b(no|nope|something else|another|different)\b/.test(input)) {
          text = "Fair enough. Change of subject?";
        } else if (/\b(sad|lonely|bad day|tired|rough day)\b/.test(input)) {
          text = "Sorry it's been a long day. We can sit by the water a bit. No rush.";
        } else {
          reply = {
            text,
            links: [],
            prompts:
              last === "unknown"
                ? ["Projects", "Fishing", "Any quests?"]
                : ["About " + p.friend, "Your pick", "Any quests?"],
          };
          break;
        }
        topic = last ?? "hello";
        reply = { text, links: [], prompts: personal };
      }
    }
  }
  const engage = progress && !earned.includes(progress) ? progress : undefined;
  return {
    engage,
    reply,
    memory: {
      milestones: engage ? [...earned, engage] : earned,
      choice,
      interest: isDestination(topic) ? topic : memory?.interest,
      topic,
      turns: (memory?.turns ?? 0) + 1,
      fish: context.fish,
      delivered: context.delivered,
      heardStory: !!memory?.heardStory || topic === "story",
      metFriend: !!memory?.metFriend || topic === "friend",
    },
  };
}
