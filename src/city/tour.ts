import type { Group, PerspectiveCamera } from "three";
import { arrival, itinerary, stops } from "./district";

// Separate director camera from the player's physics and input state.
export function frameStop(
  camera: PerspectiveCamera,
  player: Group,
  index: number,
  progress: number,
) {
  const { id } = itinerary[index];
  const stop = stops.find((p) => p.id === id)!;
  const mobile = camera.aspect < 0.9;
  const pan = Math.sin((progress - 0.5) * Math.PI);
  player.visible = index === 0;
  if (index === 0) {
    player.position.set(0, 0.145, 7.6);
    player.rotation.y = 0;
    const depth = mobile ? 4.05 : 4.6;
    camera.position.set(pan * 1.03, 1.96, 7.6 + depth + 0.7 * (1 - progress));
    camera.lookAt(0, 1.47, 7.6);
    return;
  }
  const { yaw } = arrival(stop);
  const small = "paint" in stop;
  const offset = pan * (small ? 1.6 : 2.35);
  const distance = (small ? 11 : 14.4) + (mobile ? 1.3 : 0) - progress * 1.15;
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  camera.position.set(
    stop.x + sin * distance + offset * cos,
    (small ? 4.1 : 5.8) + 1.7 * (1 - progress),
    stop.z + cos * distance - offset * sin,
  );
  camera.lookAt(stop.x, small ? 2.2 : 4.25, stop.z);
}
