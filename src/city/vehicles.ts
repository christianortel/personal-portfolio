import * as T from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { activeVehicle, vehicles } from "./mobility";
import { pedalPitch } from "./rig";
import { shadowTexture, release } from "./shapes";
import { batchVehicle } from "./vehicleLod";

// A single unlit pavement patch per vehicle avoids dynamic lights and shadows.
function spill(bike: boolean, rear: boolean) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  for (const x of bike ? [32] : [21, 43]) {
    const g = ctx.createRadialGradient(x, rear ? 48 : 16, 0, x, 32, 25);
    g.addColorStop(0, "#fff");
    g.addColorStop(0.38, "rgba(255,255,255,0.56)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
  }
  const material = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    color: rear ? 0xff2516 : 0xffe4a1,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(bike ? 2.4 : 4.4, rear ? 2.8 : 8), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, 0.025, (rear ? -1 : 1) * ((bike ? 0.85 : 2.18) + (rear ? 0.3 : 1.65)));
  mesh.visible = false;
  mesh.raycast = () => {};
  return mesh;
}

// Broad occlusion under the floor pan plus tight contact at all four tyres.
// Bake into the existing shadow plane rather than drawing wheel decals.
function undercarriage() {
  const map = shadowTexture();
  const canvas = map.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d")!;
  function patch(x: number, y: number, width: number, depth: number) {
    ctx.setTransform(width, 0, 0, depth, x, y);
    const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    gradient.addColorStop(0, "rgba(20,18,30,.76)");
    gradient.addColorStop(0.54, "rgba(20,18,30,.5)");
    gradient.addColorStop(1, "rgba(20,18,30,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(-1, -1, 2, 2);
  }
  patch(48, 48, 40, 47);
  for (const x of [23, 73]) for (const y of [26, 70]) patch(x, y, 10, 8);
  return map;
}

export function animateRide(
  rig: ReturnType<typeof batchVehicle>,
  distance: number,
  turn: number,
  pace: number,
  opening: number,
  boarding: number,
) {
  const { wheels, steering, rider } = rig;
  const bike = rider.bike;
  for (const { node, factor } of wheels) {
    if (!bike || factor > 0) node.rotateX(distance * factor);
  }
  for (const s of steering) s.rotation.y = -turn * (bike ? 0.32 : 0.48) * (1 - pace * 0.42);
  rig.occupy(true, turn, opening, boarding);
  if (!bike) return;
  // The updated anchors include the signed crank rotation. Cancel that
  // parent rotation before setting the absolute pitch of each pedal.
  for (const { node } of wheels) {
    if (node.name !== "pedal_L" && node.name !== "pedal_R") continue;
    const foot = rider.feet[node.name === "pedal_L" ? 1 : 0];
    node.rotation.x = pedalPitch(foot.y, foot.z) - node.parent!.rotation.x;
  }
}

export function fleet(scene: T.Scene, onLoad: (index: number, ok: boolean) => void) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  let closing = false;
  const shadeMap = undercarriage();
  let castShadows = true;
  const rigs: ReturnType<typeof batchVehicle>[] = [];
  const colors = [0, 0xfd422d, 0x178d83];
  const models = vehicles.map(({ mode, model }, index) => {
    const root = new T.Group();
    const bike = mode === "bike";
    const front = spill(bike, false),
      rear = spill(bike, true);
    let last = 0,
      occupied = false,
      transition = 0,
      travel = 0,
      filteredSpeed = 0,
      roll = 0,
      pitch = 0,
      bounce = 0;
    const shade = new T.Mesh(
      new T.PlaneGeometry(bike ? 1.15 : 3, bike ? 2.45 : 6),
      new T.MeshBasicMaterial({
        map: bike ? shadowTexture() : shadeMap,
        transparent: true,
        depthWrite: false,
      }),
    );
    shade.rotation.x = -Math.PI / 2;
    shade.position.y = 0.009;
    shade.raycast = () => {};
    root.add(shade, front, rear);
    scene.add(root);
    void loader
      .loadAsync("/vehicles/" + model + ".glb")
      .then((gltf) => {
        const body = gltf.scene;
        if (closing) {
          release(body);
          return;
        }
        const rig = batchVehicle(body, bike, colors[index]);
        rigs[index] = rig;
        for (const mesh of rig.meshes) mesh.castShadow = castShadows && mesh.receiveShadow;
        root.add(rig.detail, rig.proxy);
        onLoad(index, true);
      })
      .catch((error) => {
        if (!closing) {
          console.error("Could not load " + model, error);
          onLoad(index, false);
        }
      });
    return {
      root,
      get rider() {
        return rigs[index]?.rider;
      },
      update(
        distance: number,
        turn: number,
        braking = false,
        night = false,
        speed?: number,
        low = false,
        distanceToPlayer = 0,
        active = index === activeVehicle || !!(distance || turn || speed),
        reduced = false,
        rain = false,
      ) {
        const rig = rigs[index];
        if (!rig) return;
        const { chassis, steering, lamps } = rig;
        const far = rig.setRange(low, distanceToPlayer, active);
        const now = performance.now();
        if (occupied !== active) {
          occupied = active;
          transition = now;
        }
        const phase = reduced || far || !transition ? 1 : Math.min(1, (now - transition) / 540);
        const opening = Math.sin(Math.PI * phase) ** 2;
        const lights = active && (night || rain);
        rig.rainfall.value = Number(rain);
        lamps.set(lights ? 2.4 : 0.08, braking ? 4 : lights ? 0.65 : 0.05);
        front.visible = lights;
        front.material.opacity = (bike ? 0.25 : 0.42) * (rain ? 1.28 : 1);
        front.scale.set(rain ? 0.86 : 1, rain ? 1.32 : 1, 1);
        rear.visible = braking || lights;
        rear.material.opacity = (braking ? 0.72 : 0.22) * (bike ? 0.5 : 1);
        rear.scale.set(rain ? 0.81 : 1, rain ? 1.7 : 1, 1);
        if (!active) {
          rig.occupy(false, 0, opening, 0);
          if (last) {
            last = filteredSpeed = pitch = roll = bounce = 0;
            chassis.rotation.set(0, 0, 0);
            chassis.position.y = 0;
            for (const s of steering) s.rotation.y = 0;
          }
          return;
        }
        const dt = last ? T.MathUtils.clamp((now - last) / 1000, 1 / 240, 1 / 15) : 1 / 60;
        last = now;
        const velocity = speed ?? distance / dt;
        const pace = Math.min(1, Math.abs(velocity) / (bike ? 9 : 17));
        travel += distance;
        const impulse = T.MathUtils.clamp(filteredSpeed - velocity, -3, 3);
        filteredSpeed = T.MathUtils.damp(filteredSpeed, velocity, 7, dt);
        roll = reduced ? 0 : T.MathUtils.damp(roll, turn * pace * (bike ? 0.23 : -0.067), 10, dt);
        pitch = reduced ? 0 : T.MathUtils.damp(pitch, bike ? 0 : 0.016 * impulse, 12, dt);
        bounce = reduced ? 0 : T.MathUtils.damp(bounce, Math.abs(impulse) * 0.008, 10, dt);
        chassis.rotation.set(pitch, 0, roll);
        chassis.position.y = bike || reduced ? 0 : pace * 0.013 * Math.sin(travel * 1.65) - bounce;
        animateRide(
          rig,
          distance,
          turn,
          pace,
          opening,
          1 - T.MathUtils.smoothstep(phase, 0.12, 0.77),
        );
      },
    };
  });
  return {
    models,
    setShadowCasting(enabled: boolean) {
      castShadows = enabled;
      rigs.forEach(({ meshes }) => {
        for (const mesh of meshes) mesh.castShadow = enabled && mesh.receiveShadow;
      });
    },
    customize(color: number) {
      const active = activeVehicle;
      if (active < 0 || vehicles[active].mode !== "car") return;
      colors[active] = color;
      rigs[active]?.paint.setHex(color);
    },
    dispose() {
      closing = true;
    },
  };
}
