import PF from "pathfinding";
import type { Block } from "./shapes";
type Point = { x: number; z: number };
export const islands = {
  research: "Peptipedia",
  agents: "Agent World",
  wellness: "Kraken",
} as const;
export type Island = keyof typeof islands;
export function ferryDock(island: Island) {
  return landmarks[island === "research" ? 2 : island === "agents" ? 3 : 0];
}
export const piers = [-22, 12];
export const landmarks = [
  { name: "East Marina", x: 36.75, z: -22, yaw: -Math.PI / 2, action: "fishing" },
  { name: "Aquarium", x: -36.75, z: 12, yaw: Math.PI / 2, action: "aquarium" },
  { name: "Research Pier", x: -36.75, z: -22, yaw: Math.PI / 2, action: "wiki" },
  { name: "Agent Pier", x: 36.75, z: 12, yaw: -Math.PI / 2, action: "prison" },
  { name: "Ortel Athletics", x: 24, z: -32.5, yaw: 0, action: "gym" },
] as const;
// Rasterize axis-aligned solids with clearance for Rapier's walking capsule.
// Build the static grid once per location; parked cars move between taps.
export function routesFor(blocks: Block[], inside = false, island = false) {
  const w = island ? 27 : inside ? 17 : 77,
    h = island ? 27 : inside ? 15 : 81;
  const grid = new PF.Grid(2 * w + 1, 2 * h + 1);
  const finder = new PF.AStarFinder({ diagonalMovement: PF.DiagonalMovement.OnlyWhenNoObstacles });
  function mark(g: PF.Grid, b: Block) {
    const dx = b.w / 2 + 0.48,
      dz = b.d / 2 + 0.48;
    for (
      let i = Math.max(0, Math.ceil((b.x - dx) * 2 + w));
      i <= Math.min(w * 2, (b.x + dx) * 2 + w);
      i++
    )
      for (
        let j = Math.max(0, Math.ceil((b.z - dz) * 2 + h));
        j <= Math.min(h * 2, (b.z + dz) * 2 + h);
        j++
      )
        g.setWalkableAt(i, j, false);
  }
  for (const b of blocks) mark(grid, b);
  if (!inside)
    for (let i = 0; i <= w * 2; i++)
      for (let j = 0; j <= h * 2; j++) {
        const x = Math.abs((i - w) / 2),
          z = (j - h) / 2;
        if (
          Math.abs(z) > 39.5 ||
          x > 37.25 ||
          (x > 31.5 && !piers.some((n) => Math.abs(n - z) < 0.7))
        )
          grid.setWalkableAt(i, j, false);
      }
  return (from: Point, to: Point, parked: Block[] = []) => {
    const g = grid.clone();
    parked.forEach((b) => mark(g, b));
    function anchor(p: Point) {
      const x = Math.round(p.x * 2 + w),
        z = Math.round(p.z * 2 + h);
      if (g.isWalkableAt(x, z)) return [x, z];
      let best = Infinity,
        pair: number[] = [];
      for (let i = x - 4; i <= x + 4; i++)
        for (let j = z - 4; j <= z + 4; j++) {
          const d = Math.hypot(i - x, j - z);
          if (d < best && g.isWalkableAt(i, j)) {
            best = d;
            pair = [i, j];
          }
        }
      return pair;
    }
    const [x, z] = anchor(from),
      [a, b] = anchor(to);
    if (x === undefined || a === undefined) return [];
    const path = finder.findPath(x, z, a, b, g);
    if (path.length < 2) return [];
    return PF.Util.compressPath(path)
      .slice(1)
      .map(([i, j]) => ({ x: (i - w) / 2, z: (j - h) / 2 }));
  };
}
