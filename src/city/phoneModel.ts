import {
  Activity,
  Award,
  Backpack,
  BriefcaseBusiness,
  CalendarDays,
  Camera,
  CarFront,
  Dumbbell,
  FileText,
  Fish,
  FishSymbol,
  Gamepad2,
  History,
  House,
  Images,
  Library,
  ListChecks,
  Map,
  MessagesSquare,
  Music,
  Newspaper,
  Package,
  PartyPopper,
  Sailboat,
  SlidersHorizontal,
  Store,
  Trophy,
  UserRound,
  Wallet,
} from "lucide-react";
import type { Passport } from "./Phone";
import { events } from "./control";

export const dock = [
  ["resume", "Résumé", FileText, "#305cc5", "Recruiter view · Christian Ortel CV"],
  ["collection", "Projects", Library, "#c54226", "Project library case studies portfolio"],
  ["contact", "Contact", UserRound, "#0b806c", "Christian Ortel email LinkedIn"],
  ["map", "Map", Map, "#1974a0", "City map travel"],
] as const;

export const screens = [
  {
    name: "City",
    apps: [
      ["news", "City News", Newspaper, "#a74625", "Harbor dispatches"],
      ["contacts", "People", MessagesSquare, "#087961", "Contacts residents messages"],
      ["planner", "Planner", CalendarDays, "#156e9a", "Schedule appointments"],
      ["jobs", "Dispatch", Package, "#a95412", "Delivery jobs courier"],
      ["wallet", "Wallet", Wallet, "#435773", "Coins balance"],
      ["bag", "Backpack", Backpack, "#a64a33", "Bag gear inventory"],
      ["shop", "Market", Store, "#007783", "Shop"],
      ["ops", "City ops", Activity, "#225b71", "City operations analytics"],
    ],
  },
  {
    name: "Play",
    apps: [
      ["events", "Race Day", Trophy, "#a15113", "Harbor Race Day · Coach Atlas"],
      ["regatta", "Regatta", Sailboat, "#12699e", "Harbor regatta boat"],
      ["angler", "Fishing", Fish, "#10789d", "Angler log"],
      ["aquarium", "Aquarium", FishSymbol, "#4758b4", "Fish"],
      ["arcade", "Arcade", Gamepad2, "#ac346e", "Games"],
      ["fitness", "Fitness", Dumbbell, "#157748", "Gym athletics"],
      ["garage", "Garage", CarFront, "#5f51ae", "Vehicles car bike"],
      ["quests", "Missions", ListChecks, "#84621d", "Side quests"],
    ],
  },
  {
    name: "Personal",
    apps: [
      ["photo", "Camera", Camera, "#bd4330", "Take photo"],
      ["gallery", "Photos", Images, "#a3426f", "Gallery album"],
      ["music", "Music", Music, "#b83156", "Harbor radio"],
      ["home", "Loft", House, "#16738e", "Home apartment wardrobe"],
      ["ventures", "Ventures", BriefcaseBusiness, "#177e78", "Businesses"],
      ["career", "Career", History, "#5562a6", "Timeline work experience"],
      ["records", "Passport", Award, "#9a5612", "Milestones records XP"],
      ["world", "Settings", SlidersHorizontal, "#48586e", "Scene settings weather"],
    ],
  },
] as const;

const apps = [
  ...dock,
  ["festival", "Harbor Festival", PartyPopper, "#aa3f4d", "Events"],
  ...screens.flatMap((screen) => [...screen.apps]),
  ["sal", "Captain Sal", MessagesSquare, "#087961", "Messages"],
] as const;
export type PhoneApp = (typeof apps)[number];
export type Destination = PhoneApp[0];

function normalize(text: string) {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function searchApps(query: string) {
  const words = normalize(query).split(/\s+/);
  return apps.filter(([, name, , , keywords]) => {
    const text = normalize(name + " " + keywords);
    return words.every((word) => text.includes(word));
  });
}

export function notifications(event: string, p: Passport) {
  const { catchName, bestLap, ledger } = p.journey;
  const latest = ledger.at(-1);
  const notes: { id: Destination; title: string; detail: string }[] = [
    {
      id: "sal",
      title: "Captain Sal",
      detail: catchName
        ? "Nice " + catchName + "! See you at the pier."
        : p.fish
          ? "Heard you landed one. How big?"
          : "Something took my rod last night.",
    },
    {
      id: "events",
      title: "Harbor Race Day",
      detail: "Coach Atlas" + (bestLap ? " · Best " + (bestLap.ms / 1000).toFixed(2) + " s" : ""),
    },
    {
      id: "regatta",
      title: "Harbor regatta",
      detail: p.bestBoat ? "Best " + (p.bestBoat / 1000).toFixed(2) + " s" : "East Marina",
    },
  ];
  if (latest) {
    notes.unshift({
      id: "wallet",
      title: "Wallet",
      detail: latest.reason + " · " + (latest.delta > 0 ? "+" : "") + latest.delta + " ¢",
    });
  }
  if (event === "market" || event === "festival" || event === "race" || event === "regatta") {
    const id = event === "market" ? "shop" : event === "race" ? "events" : event;
    const existing = notes.findIndex((note) => note.id === id);
    if (existing >= 0) notes.splice(existing, 1);
    notes.unshift({ id, title: events[event], detail: "Happening now" });
  }
  return notes;
}
