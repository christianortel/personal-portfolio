import { clockLabel } from "./control";
import type { RoomId } from "./district";
import { appointments } from "./progress";

// Hours follow the promenade shifts. A host's permanent indoor contact point
// can differ from their street route (e.g. Jo delivers to Founders Row).
type Routine = [
  start: number,
  end: number,
  place: string,
  early: string,
  late: string,
  off: string,
  room?: RoomId,
];
const routines: Record<string, Routine> = {
  Ava: [8, 18, "Ortel Bank", "Rolling coins", "Balancing the till", "Practicing a waltz", "work"],
  Miles: [
    8,
    18,
    "Ortel Bank",
    "Checking the ledger",
    "Closing the books",
    "Sorting ticket stubs",
    "profile",
  ],
  Jules: [
    8,
    20,
    "Code Studio",
    "Sketching routes",
    "Testing the new map",
    "Drawing shortcuts",
    "projects",
  ],
  Nico: [
    10,
    24,
    "Arcade",
    "Warming up the cabinets",
    "Chasing a high score",
    "Resting my thumbs",
    "arcade",
  ],
  Rae: [10, 24, "Arcade", "Checking microphones", "Calling the finals", "Editing the highlights"],
  Sam: [
    7,
    20,
    "Tallownaise",
    "Slicing the first loaf",
    "Testing a new special",
    "Writing tomorrow's menu",
    "ventures",
  ],
  Mina: [
    7,
    18,
    "Suffolk",
    "Taking lecture notes",
    "Sketching the school gate",
    "Counting windows",
    "school",
  ],
  Eli: [
    10,
    23,
    "Social Club",
    "Tuning up",
    "Playing the late set",
    "Writing a new chorus",
    "community",
  ],
  Jo: [
    6,
    18,
    "Founders Row",
    "Loading parcels",
    "Making the last rounds",
    "Folding route maps",
    "contact",
  ],
  Dev: [
    8,
    22,
    "Arcade",
    "Replacing a joystick",
    "Checking the coin slots",
    "Rebuilding a doorbell",
  ],
  Tess: [18, 7, "Suffolk", "Checking the gates", "Making the dawn rounds", "Catching up on sleep"],
  Kai: [8, 19, "Social Club", "Trimming stems", "Dressing the stage", "Pressing petals"],
  Imani: [
    7,
    19,
    "Motionless Labs",
    "Checking records",
    "Reviewing reports",
    "Solving a crossword",
    "labs",
  ],
  Otis: [7, 19, "Motionless Labs", "Reading the archive", "Indexing notes", "Writing a new clue"],
  Bea: [
    9,
    21,
    "Peptipedia",
    "Checking references",
    "Reading final proofs",
    "Answering letters",
    "wiki",
  ],
  Luca: [
    7,
    19,
    "Bike shop",
    "Checking tire pressure",
    "Logging a time trial",
    "Planning a coastal ride",
  ],
  Noor: [
    8,
    18,
    "Ortel Auto",
    "Listening for rattles",
    "Finishing inspections",
    "Restoring a radio",
  ],
  Max: [8, 18, "Ortel Auto", "Laying out tools", "Testing the repairs", "Practicing impressions"],
  "Captain Sal": [
    5,
    19,
    "East Marina",
    "Checking the tide",
    "Tying up the boats",
    "Updating the logbook",
  ],
  Barry: [
    10,
    20,
    "South Quay",
    "Marking out the league table",
    "Judging the final round",
    "Reviewing the rulebook",
  ],
  Vincent: [9, 21, "Aquarium", "Mixing watercolors", "Painting portraits", "Cleaning brushes"],
  "Coach Atlas": [
    6,
    18,
    "Ortel Athletics",
    "Setting up stations",
    "Recording personal bests",
    "Sharpening pencils",
  ],
  "Max Power": [
    9,
    21,
    "Ortel Athletics",
    "Counting plates",
    "Comparing scores",
    "Memorizing the board",
  ],
  Dante: [7, 19, "Rooftop club", "Timing rounds", "Practicing footwork", "Polishing the bell"],
  "Professor Reed": [
    10,
    20,
    "Rooftop club",
    "Cataloging programs",
    "Reading footnotes",
    "Listening to concert tapes",
  ],
  Nina: [
    12,
    22,
    "Kraken recovery",
    "Walking the course",
    "Calling the finish",
    "Learning new greetings",
  ],
  Gus: [8, 21, "Kraken recovery", "Loading film", "Shooting the skyline", "Developing prints"],
};

const outings: Record<string, [string[], string]> = {
  market: [["Luca", "Noor", "Max"], "Shopping at South Quay"],
  regatta: [["Dev", "Bea", "Captain Sal", "Vincent"], "Watching the regatta at East Marina"],
  festival: [["Mina", "Eli", "Kai"], "Joining the festival on College Lane"],
  race: [["Luca", "Noor", "Max", "Nina", "Gus", "Coach Atlas"], "Following the street race"],
};

export function residentSchedule(name: string, hour: number, rain: boolean, event = "none") {
  const [start, end, place, early, late, off, room]: Routine = Object.hasOwn(routines, name)
    ? routines[name]
    : [9, 17, "Harbor Square", "Opening up", "Closing up", "Off duty"];
  const duration = (end - start + 24) % 24;
  const elapsed = (((hour - start) % 24) + 24) % 24;
  const onDuty = elapsed < duration;
  const outing = Object.hasOwn(outings, event) ? outings[event] : undefined;
  let action = off;
  if (onDuty) {
    action = (elapsed < duration / 2 ? early : late) + " at " + place;
    if (outing?.[0].includes(name)) action = outing[1];
    else if (rain && elapsed >= 1 && elapsed < duration - 1) action = "Sheltering near " + place;
    else if (hour >= 12 && hour < 13) action = "Lunch near " + place;
  }
  const meeting = appointments.find((entry) => entry[2] === name);
  if (meeting && Math.floor(hour) === meeting[0]) action = meeting[1];
  const next =
    meeting && onDuty && hour < meeting[0]
      ? meeting[1] + " at " + clockLabel(meeting[0])
      : onDuty
        ? "Off at " + clockLabel(end)
        : "Back at " + clockLabel(start);
  return { action, place, start, end, next, room, onDuty, meeting };
}

export function relationship(level: number) {
  if (level >= 9) return "Confidant";
  if (level >= 5) return "Friend";
  if (level >= 2) return "Familiar face";
  return level ? "Acquaintance" : "New contact";
}
