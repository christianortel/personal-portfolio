import {
  BriefcaseBusiness,
  CodeXml,
  GraduationCap,
  HeartHandshake,
  Store,
  Gamepad2,
  Mail,
  UserRound,
  BookOpen,
  FlaskConical,
  Bike,
  CarFront,
} from "lucide-react";

export const places = [
  {
    id: "work",
    name: "Experience",
    sign: "ORTEL  BANK",
    address: "Market Street",
    x: -12,
    z: -6,
    face: 1,
    color: "#2874bf",
    wall: 0xf6ac65,
    trim: 0x19547c,
    icon: BriefcaseBusiness,
    h: 10,
  },
  {
    id: "projects",
    name: "Projects",
    sign: "CODE  STUDIO",
    address: "Market Street",
    x: 12,
    z: -6,
    face: -1,
    color: "#7951c0",
    wall: 0x66c4c2,
    trim: 0x23596a,
    icon: CodeXml,
    h: 8.8,
  },
  {
    id: "ventures",
    name: "Ventures",
    sign: "TALLOWNAISE",
    address: "Founders Row",
    x: -12,
    z: -16.8,
    face: 1,
    color: "#d25429",
    wall: 0xffdf93,
    trim: 0xc24b35,
    icon: Store,
    h: 7.8,
  },
  {
    id: "arcade",
    name: "Arcade",
    sign: "ARCADE",
    address: "Founders Row",
    x: 12,
    z: -16.8,
    face: -1,
    color: "#c14c7f",
    wall: 0xff9cad,
    trim: 0x754784,
    icon: Gamepad2,
    h: 9.5,
  },
  {
    id: "school",
    name: "Education",
    sign: "SUFFOLK",
    address: "College Lane",
    x: -12,
    z: 13.8,
    face: 1,
    color: "#4762a5",
    wall: 0xda7e60,
    trim: 0x395784,
    icon: GraduationCap,
    h: 10.8,
  },
  {
    id: "community",
    name: "Community",
    sign: "SOCIAL CLUB",
    address: "College Lane",
    x: 12,
    z: 13.8,
    face: -1,
    color: "#158068",
    wall: 0xffcc87,
    trim: 0x319575,
    icon: HeartHandshake,
    h: 7.6,
  },
  {
    id: "profile",
    name: "About me",
    sign: "CITY HALL",
    address: "Clocktower Plaza",
    x: 0,
    z: -35,
    face: 0,
    color: "#137f89",
    wall: 0xf6bc75,
    trim: 0x208d85,
    icon: UserRound,
    h: 8.5,
  },
  {
    id: "contact",
    name: "Contact",
    sign: "POST OFFICE",
    address: "South Quay",
    x: 0,
    z: 33,
    face: 2,
    color: "#d24f41",
    wall: 0xf99269,
    trim: 0xb84232,
    icon: Mail,
    h: 7.8,
  },
] as const;
export type Place = (typeof places)[number];
export type PlaceId = Place["id"];
export type Mode = "walk" | "bike" | "car";
export const kiosks = [
  {
    id: "labs",
    name: "Motionless Labs",
    x: -12,
    z: -34,
    paint: 0x287cb3,
    icon: FlaskConical,
    color: "#246fa7",
    href: "https://motionlesslabs.com",
  },
  {
    id: "wiki",
    name: "Peptipedia",
    x: 12,
    z: -34,
    paint: 0x2db499,
    icon: BookOpen,
    color: "#147e70",
    href: "https://peptipedia.xyz",
  },
  { id: "bike", name: "Bike shop", x: -12, z: 34, paint: 0xe88237, icon: Bike, color: "#9d540f" },
  {
    id: "car",
    name: "Ortel Auto",
    x: 12,
    z: 34,
    paint: 0xe06954,
    icon: CarFront,
    color: "#bb3b29",
  },
] as const;
export type Kiosk = (typeof kiosks)[number];
export type Brand = Exclude<Kiosk["id"], Mode>;
export type RoomId = PlaceId | Brand;
export const itinerary: { id: RoomId; name: string }[] = [
  { id: "profile", name: "Christian Ortel" },
  { id: "work", name: "Ortel Bank" },
  { id: "projects", name: "Code Studio" },
  { id: "ventures", name: "Tallownaise" },
  { id: "labs", name: "Motionless Labs" },
  { id: "wiki", name: "Peptipedia" },
  { id: "school", name: "Suffolk" },
  { id: "community", name: "Social Club" },
  { id: "arcade", name: "Arcade" },
  { id: "contact", name: "Post Office" },
];
export const stops = [...places, ...kiosks];
export type Stop = (typeof stops)[number];
export const rooms = stops.filter((p) => p.id !== "car" && p.id !== "bike");
export function arrival(p: Stop) {
  const yaw = "face" in p ? (p.face * Math.PI) / 2 : p.z < 0 ? 0 : Math.PI;
  const dir = direction(yaw);
  const distance = "face" in p ? 8.2 : 5.3;
  return { x: p.x + dir.x * distance, z: p.z + dir.z * distance, yaw };
}
export type Panel =
  | PlaceId
  | Brand
  | keyof typeof import("./control").titles
  | "guide"
  | "welcome"
  | "map"
  | "help"
  | "ops"
  | "world"
  | "garage"
  | "collection"
  | "jobs";
export const spawn = { x: 0, z: 5 };
export const direction = (angle: number) => ({ x: Math.sin(angle), z: Math.cos(angle) });
export function doorway(p: Place, distance = 6.4) {
  const dir = direction((p.face * Math.PI) / 2);
  return { x: p.x + dir.x * distance, z: p.z + dir.z * distance };
}
export const tokens = [
  [-1.5, 0],
  [-1.4, -7],
  [-1.3, -15],
  [0, -25],
  [-21, -25],
  [21, -25],
  [-24, 3],
  [24, 3],
  [-21, 24],
  [21, 24],
  [0, 24],
  [1, 14],
];
export const lanesX = [-24, 0, 24];
export const lanesZ = [-25, 4, 24];
export const boundary = { x: 32, z: 40 };
export const puzzles = [
  {
    title: "The missing row",
    hint: "The report doubles every day. Which count belongs in the gap?",
    data: "6   12   24   ?   96",
    options: ["36", "42", "48", "54"],
    answer: "48",
    reason: "Each count is twice the previous count.",
  },
  {
    title: "Duplicate orders",
    hint: "How many distinct order IDs were placed at the market?",
    data: "A7   A8   A7   B1   A8   C2",
    options: ["3", "4", "5", "6"],
    answer: "4",
    reason: "A7, A8, B1 and C2 each count once.",
  },
  {
    title: "The harbor ferry",
    hint: "Which number is the median passenger count?",
    data: "19   6   28   11   14",
    options: ["11", "14", "15", "19"],
    answer: "14",
    reason: "Sorted, the middle value is 14.",
  },
];
export const district = (x: number, z: number) =>
  Math.abs(x) > 31.5
    ? "Marina"
    : Math.abs(x) > 20
      ? "Bayside Drive"
      : z < -21
        ? "Clocktower Plaza"
        : z < -11
          ? "Founders Row"
          : z < 1
            ? "Market Street"
            : z < 9
              ? "Harbor Square"
              : z < 20
                ? "College Lane"
                : "South Quay";
