import * as T from "three";
import { places } from "./district";
import { tau, v } from "./shapes";

export function animateTown(scene: T.Scene) {
  const clock = places.find((p) => p.id === "profile")!;
  const hands = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshBasicMaterial(), 3);
  hands.name = "clock-hands";
  hands.position.set(clock.x, 11.52, clock.z + 2.42);
  hands.boundingSphere = new T.Sphere(new T.Vector3(), 1.4);
  scene.add(hands);
  const rotation = new T.Matrix4();
  const size = new T.Vector3();
  function hand(i: number, length: number, angle: number) {
    const center = (length - 0.12) / 2;
    const matrix = rotation
      .makeRotationZ(angle)
      .scale(size.set(i === 2 ? 0.044 : 0.13, length + 0.12, 0.043))
      .setPosition(-Math.sin(angle) * center, Math.cos(angle) * center, i * 0.05);
    hands.setMatrixAt(i, matrix);
  }
  for (let i = 0; i < 3; i++) hands.setColorAt(i, new T.Color(i === 2 ? 0xdc583f : 0x193643));
  const cloth = new T.PlaneGeometry(1.5, 0.79, 12, 2).translate(0.75, 0, 0);
  const pos = cloth.attributes.position;
  // A shallow swallowtail and a reinforced leading edge.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    pos.setX(i, x - 0.22 * (1 - Math.abs(pos.getY(i)) / 0.395) * (x / 1.5) ** 5);
  }
  const breeze = { value: 0 };
  const fabric = new T.MeshLambertMaterial({ side: T.DoubleSide });
  fabric.onBeforeCompile = (shader) => {
    shader.uniforms.breeze = breeze;
    // Derive the normal from the same folds rather than rewriting a shared
    // vertex buffer every frame. Each mast sees the gust at a different time.
    shader.vertexShader =
      `uniform float breeze;
      varying vec2 flagUV;
    ` +
      shader.vertexShader
        .replace(
          "#include <beginnormal_vertex>",
          `#include <beginnormal_vertex>
        flagUV = uv;
        vec2 mast = instanceMatrix[3].xz;
        float phase = dot(mast, vec2(.39, .24));
        float gust = .124 + .048 * sin(phase - breeze * 1.81);
        float fold = position.x * 4.2 + position.y * 1.2 + phase - breeze * 4.4;
        float flutter = position.x * 8.4 - position.y * 2. + phase - breeze * 7.1;
        float crease = sin(fold);
        vec2 slope = vec2(gust, .033) * cos(vec2(fold, flutter));
        float wave = gust * crease + .033 * sin(flutter);
        float dx = wave + position.x * dot(slope, vec2(4.2, 8.4));
        float dy = position.x * dot(slope, vec2(1.2, -2.));
        objectNormal = normalize(vec3(-dx, -dy, 1.));`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        transformed.z += position.x * wave;
        transformed.y -= position.x * (.04 - .029 * crease);`,
        );
    shader.fragmentShader =
      "varying vec2 flagUV;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        // Hem and gold hoist tape soften together as the cloth recedes.
        vec2 aa = max(fwidth(flagUV), vec2(.008));
        float hem = smoothstep(.443 - aa.y, .443 + aa.y, abs(flagUV.y - .5));
        float trim = 1. - smoothstep(.044 - aa.x, .044 + aa.x, abs(flagUV.x - .16));
        diffuseColor.rgb *= 1. - .29 * hem;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1., .78, .38), trim);`,
      );
  };
  const flags = new T.InstancedMesh(cloth, fabric, places.length);
  flags.name = "harbor-pennants";
  places.forEach((p, i) => {
    const tower = p.id === "profile";
    const matrix = new T.Matrix4().makeRotationY((p.face * Math.PI) / 2).setPosition(p.x, 0, p.z);
    flags.setMatrixAt(
      i,
      matrix.setPosition(
        v(tower ? 0 : 3, tower ? 18 : p.h + 2.94, tower ? 0 : 2).applyMatrix4(matrix),
      ),
    );
    flags.setColorAt(i, new T.Color(tower ? 0xf65245 : p.trim));
  });
  scene.add(flags);
  let tick = -1;
  const format = new Intl.DateTimeFormat("en-GB", {
    timeZone: "America/New_York",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  return (t: number, reduced: boolean) => {
    const count = reduced ? 2 : 3;
    if (!reduced) breeze.value = t;
    const period = reduced ? 60000 : 1000;
    const now = Math.floor(Date.now() / period) * period;
    if (tick !== now || hands.count !== count) {
      hands.count = count;
      tick = now;
      const [hours, minutes, seconds] = format.format(now).split(":").map(Number);
      hand(0, 0.77, (-tau * (hours + minutes / 60)) / 12);
      hand(1, 1.08, (-tau * (minutes + seconds / 60)) / 60);
      if (!reduced) hand(2, 1.23, (-tau * seconds) / 60);
      hands.instanceMatrix.needsUpdate = true;
    }
  };
}
