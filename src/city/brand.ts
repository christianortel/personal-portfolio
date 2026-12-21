import * as T from "three";
import type { Builder } from "./shapes";

export type BrandId = "ventures" | "labs";
const base = "/city-brands/";
const print = "bpc-157-10mg.png";
const enso = "enso-b482b1d66fd5-192.webp";
export const branding = {
  ventures: {
    title: "Tallownaise",
    subtitle: "Beef tallow mayonnaise",
    logo: base + "tallownaise-logo.webp",
    photo: base + "jar-hero.webp",
  },
  labs: {
    title: "Motionless Labs",
    subtitle: "BPC-157 · Research use only",
    logo: base + enso,
    photo: base + "bpc-157-10mg.jpg",
  },
};

const tau = Math.PI * 2;
const wrap = tau - 0.19;
const printArc = ((2800 / 1200) * 2.19) / 1.009;
const frontU = 1120 / 2800;
export const vialReverse = (frontU - 2290 / 2800) * printArc;

// Tallownaise renderer.ts: original glass, rolled lid and still-life coordinates.
// Cross-sections in model units, radius and distance from the top.
// The cap has its own skirt and lining. Under it the glass turns in
// over the lip and meets the surface of the spread at radius 348.
const cap = [
  [0, 62],
  [332, 62],
  [340, 62],
  [347, 61],
  [351, 58],
  [354, 54],
  [358, 52],
  [363, 51],
  [390, 51],
  [397, 53],
  [401, 57],
  [402, 62],
  [402, 98],
  [401, 102],
  [403, 106],
  [404, 111],
  [403, 117],
  [399, 123],
  [396, 127],
  [396, 132],
  [401, 139],
  [401, 152],
  [403, 154],
  [410, 154],
  [414, 156],
  [416, 160],
  [415, 164],
  [412, 167],
  [405, 168],
  [384, 168],
  [383, 164],
  [383, 74],
  [380, 70],
  [0, 70],
];
const body = [
  [347, 133],
  [348, 132],
  [349, 124],
  [349, 96],
  [351, 89],
  [356, 86],
  [371, 86],
  [376, 88],
  [379, 93],
  [379, 104],
  [382, 109],
  [382, 115],
  [380, 122],
  [379, 157],
  [382, 166],
  [383, 174],
  [390, 177],
  [393, 183],
  [392, 191],
  [388, 196],
  [379, 201],
  [378, 206],
  [378, 219],
  [380, 229],
  [386, 240],
  [403, 261],
  [412, 276],
  [418, 292],
  [421, 307],
  [422, 324],
  [422, 352],
  [423, 354],
  [424, 355],
  [424, 1063],
  [423, 1064],
  [422, 1065],
  [420, 1091],
  [416, 1111],
  [410, 1129],
  [402, 1145],
  [392, 1159],
  [381, 1170],
  [367, 1180],
  [350, 1188],
  [332, 1194],
  [314, 1197],
  [308, 1196],
  [296, 1190],
  [277, 1186],
  [240, 1183],
  [0, 1183],
];

// Compose a small still life from the existing product photo on the paper
// itself. Coordinates in the paths refer to the 1200px original.
function drawIngredients(ctx: CanvasRenderingContext2D, photo: HTMLImageElement) {
  function place(x: number, y: number, scale: number, left: number, top: number, outline: string) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(-left, -top);
    const path = new Path2D(outline);
    ctx.shadowColor = "#6a2c0340";
    ctx.shadowOffsetY = 6;
    ctx.shadowBlur = 10;
    ctx.fillStyle = "#fff5da";
    ctx.fill(path);
    ctx.shadowColor = "transparent";
    ctx.clip(path);
    ctx.drawImage(photo, 0, 0);
    ctx.restore();
  }
  ctx.save();
  ctx.scale(2, 2);
  place(
    236,
    72,
    0.46,
    818,
    704,
    "M836 817C800 702 962 686 1056 721Q1142 747 1123 817L1115 838Q1139 886 1122 1004C1110 1117 840 1117 824 1004Q811 870 839 832Z",
  );
  place(
    130,
    125,
    0.53,
    831,
    464,
    "M837 600C803 457 1012 416 1062 530C1090 602 1052 681 972 691Q866 695 837 600Z",
  );
  place(
    194,
    175,
    0.41,
    65,
    709,
    "M66 819C66 765 122 707 185 710C268 710 347 794 317 868C286 962 66 959 66 819Z",
  );
  ctx.restore();
}

// Textures belong to one scene. Decoding only updates the existing maps; it
// never adds meshes after a room has been released.
function artwork(studio: boolean) {
  const pending: Promise<void>[] = [];
  const sources = new Map<string, Promise<HTMLImageElement>>();
  function texture(
    files: string[],
    width: number,
    height: number,
    draw?: (ctx: CanvasRenderingContext2D, images: HTMLImageElement[]) => void,
  ) {
    const c = document.createElement("canvas");
    const scale = Math.min(1, (studio ? 3072 : 1024) / width);
    c.width = Math.round(width * scale);
    c.height = Math.round(height * scale);
    const ctx = c.getContext("2d")!;
    ctx.scale(c.width / width, c.height / height);
    ctx.imageSmoothingQuality = "high";
    const map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = studio ? 8 : 4;
    const images = files.map((file) => {
      if (!sources.has(file)) {
        const img = new Image();
        img.src = base + file;
        sources.set(
          file,
          img.decode().then(() => img),
        );
      }
      return sources.get(file)!;
    });
    pending.push(
      Promise.all(images).then((pics) => {
        if (draw) draw(ctx, pics);
        else ctx.drawImage(pics[0], 0, 0, width, height);
        map.needsUpdate = true;
      }),
    );
    return map;
  }
  return { texture, pending };
}

// Both renderers use the same UVs. Room models use fewer radial segments,
// opaque glass and instancing. The studio resolves the recessed rims and glass.
export function buildProduct(id: BrandId, studio = true) {
  const { texture, pending } = artwork(studio);
  const root = new T.Group();
  const jar = id === "ventures";
  const height = jar ? 1146 : 4.102;
  const segments = studio ? 160 : 32;
  function surface(
    geometry: T.BufferGeometry,
    color: number,
    roughness = 0.55,
    metalness = 0,
    map?: T.Texture,
    opacity = 1,
  ) {
    const opts = {
      color,
      map: map ?? null,
      transparent: opacity < 1,
      opacity,
      depthWrite: opacity === 1,
    };
    const material = studio
      ? new T.MeshStandardMaterial({ ...opts, roughness, metalness })
      : new T.MeshPhongMaterial({ ...opts, shininess: 20, specular: 0x202020 });
    const mesh = new T.Mesh(geometry, material);
    root.add(mesh);
    return mesh;
  }
  function lathe(profile: number[][], parts = segments) {
    return new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      parts,
    );
  }
  function stamp(radius: number, y: number, map: T.Texture) {
    const mesh = surface(
      new T.CircleGeometry(radius, segments).rotateX(-Math.PI / 2),
      0xffffff,
      0.37,
      0.06,
      map,
    );
    mesh.material.transparent = true;
    mesh.position.y = y;
  }
  if (jar) {
    const photo = texture(["jar-hero.webp"], 1024, 1024);
    const reverse = texture(
      ["jar-wrap.svg", "original-nutrition.svg", "jar-ingredients.webp"],
      2952,
      1416,
      (ctx, [art, nutrition, ingredients]) => {
        ctx.drawImage(art, 0, 0);
        drawIngredients(ctx, ingredients);
        ctx.drawImage(nutrition, 936, 66);
      },
    );
    const section = (points: number[][]) => points.map(([r, h]) => [r, 624 - h]).reverse();
    const jarBody = section(
      studio
        ? body
        : [
            [0, 133],
            [379, 133],
            [393, 184],
            [378, 211],
            [420, 300],
            [422, 355],
            [422, 1063],
            [410, 1129],
            [350, 1188],
            [314, 1197],
            [0, 1183],
          ],
    );
    surface(lathe(jarBody), 0xffedc8, 0.22);
    if (studio) {
      const glaze = surface(lathe(jarBody), 0xfff5e8, 0.075, 0.32, undefined, 0.18);
      glaze.scale.set(1.002, 1.001, 1.002);
    }
    const lid = lathe(
      section(
        studio
          ? cap
          : [
              [0, 62],
              [352, 51],
              [402, 61],
              [402, 145],
              [416, 160],
              [405, 168],
              [0, 168],
            ],
      ),
      studio ? 624 : segments,
    );
    if (studio) {
      const pos = lid.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const h = 624 - pos.getY(i);
        if (h < 62 || h > 98 || Math.hypot(pos.getX(i), pos.getZ(i)) < 400) continue;
        const theta = Math.atan2(pos.getX(i), pos.getZ(i));
        const factor = 1 + 0.004 * Math.cos(156 * theta);
        pos.setXYZ(i, pos.getX(i) * factor, pos.getY(i), pos.getZ(i) * factor);
      }
      lid.computeVertexNormals();
    }
    surface(lid, 0xffc413, 0.36, 0.22);
    stamp(347, 562.5, texture(["jar-lid.svg"], 700, 700));

    // Unproject the curved edges of the original 1024px product photograph.
    const front = new T.CylinderGeometry(425, 425, 708, segments / 2, 1, true, -1.4, 2.8);
    const uv = front.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      const a = uv.getX(i) * 2.8 - 1.4;
      const y = uv.getY(i) ? 291 + 25 * Math.cos(a) : 870 + 50 * Math.cos(a);
      uv.setXY(i, (516 + 424 * Math.sin(a) * 0.815) / 1024, 1 - y / 1024);
    }
    surface(front, 0xffffff, 0.62, 0, photo).position.y = -85;
    surface(
      new T.CylinderGeometry(425, 425, 708, segments, 1, true, 1.4, tau - 2.8),
      0xffffff,
      0.62,
      0,
      reverse,
    ).position.y = -85;
    // Paper seal over the rolled lip and shoulder.
    const seal = new T.LatheGeometry(
      section([
        [403, 53],
        [404, 98],
        [406, 123],
        [403, 150],
        [418, 161],
        [407, 170],
        [395, 185],
        [381, 212],
        [389, 239],
        [417, 282],
        [424, 318],
        [425, 355],
      ]).map(([r, y]) => new T.Vector2(r, y)),
      studio ? 24 : 6,
      -0.2,
      0.4,
    );
    const pos = seal.attributes.position;
    for (let i = 0; i < pos.count; i++)
      seal.attributes.uv.setXY(
        i,
        (633 + pos.getX(i)) / 1254,
        1 - (49 + (572 - pos.getY(i)) * 1.104) / 1254,
      );
    surface(seal, 0xffffff, 0.55, 0, photo);
  } else {
    // Motionless Labs featured-vial/model.ts, in units of the glass radius.
    const glass = lathe([
      [0, -2.025],
      [0.58, -2.025],
      [0.84, -2.057],
      [0.9, -2.055],
      [0.95, -2.038],
      [0.977, -2.007],
      [0.993, -1.965],
      [1, -1.912],
      [1, -1.85],
      [1, 0.53],
      [0.998, 0.59],
      [0.987, 0.65],
      [0.966, 0.704],
      [0.937, 0.747],
      [0.893, 0.788],
      [0.834, 0.821],
      [0.756, 0.851],
      [0.719, 0.875],
      [0.7, 0.907],
      [0.695, 0.944],
      [0.695, 1.096],
      [0.727, 1.16],
      [0.754, 1.19],
      [0.75, 1.22],
    ]);
    const shell = surface(
      glass,
      studio ? 0x94baca : 0xb0d3e1,
      0.09,
      0.48,
      undefined,
      studio ? 0.43 : 1,
    );
    if (studio) {
      shell.material.side = T.DoubleSide;
      const inner = surface(
        lathe([
          [0.61, 1.18],
          [0.61, 0.94],
          [0.665, 0.819],
          [0.819, 0.729],
          [0.904, 0.624],
          [0.915, 0.52],
          [0.915, -1.768],
          [0.896, -1.887],
          [0.794, -1.935],
          [0, -1.926],
        ]),
        0xb9cbd8,
        0.11,
        0.28,
        undefined,
        0.44,
      );
      inner.material.side = T.DoubleSide;
      inner.renderOrder = 1;
      shell.renderOrder = 2;
      surface(
        lathe([
          [0, -1.925],
          [0.76, -1.93],
          [0.875, -1.885],
          [0.895, -1.84],
          [0.895, -1.24],
          [0.844, -1.22],
          [0.28, -1.201],
          [0, -1.2],
        ]),
        0xfffcf9,
        0.97,
      );
      surface(
        lathe([
          [0, 0.956],
          [0.44, 0.956],
          [0.473, 0.99],
          [0.483, 1.14],
          [0.698, 1.166],
          [0, 1.2],
        ]),
        0x17202b,
      );
    }
    surface(
      lathe([
        [0, 1.166],
        [0.701, 1.166],
        [0.79, 1.178],
        [0.83, 1.194],
        [0.859, 1.221],
        [0.87, 1.253],
        [0.872, 1.292],
        [0.872, 1.598],
        [0.89, 1.628],
        [0, 1.654],
      ]),
      0xcbd0db,
      0.27,
      0.85,
    );
    surface(
      lathe([
        [0, 1.62],
        [0.861, 1.62],
        [0.901, 1.622],
        [0.938, 1.633],
        [0.95, 1.656],
        [0.951, 1.689],
        [0.948, 1.84],
        [0.943, 1.909],
        [0.93, 1.956],
        [0.909, 1.997],
        [0.873, 2.025],
        [0.834, 2.038],
        [0.773, 2.045],
        [0.735, 2.045],
        [0.715, 2.043],
        [0.694, 2.017],
        [0.668, 2.008],
        [0.611, 2.01],
        [0.595, 2.019],
        [0.58, 2.008],
        [0, 2.007],
      ]),
      0x102347,
      0.4,
      0.3,
    );
    stamp(
      0.558,
      2.011,
      texture([enso], 256, 256, (c, [img]) => c.drawImage(img, 19, 16, 218, 224)),
    );
    if (studio) {
      const ring = surface(
        new T.TorusGeometry(0.595, 0.005, 6, 128).rotateX(Math.PI / 2),
        0xe9b856,
        0.22,
        0.64,
      );
      ring.position.y = 2.02;
    }
    // Fit excess circumference only into the margin; never stretch type or QR.
    const band = new T.CylinderGeometry(
      1.009,
      1.009,
      2.19,
      segments,
      1,
      true,
      (1 - frontU) * printArc - wrap,
      wrap,
    );
    const uv = band.attributes.uv;
    const margin = 510 / 2800;
    const blank = wrap - printArc * (1 - margin);
    for (let i = 0; i < uv.count; i++) {
      const arc = uv.getX(i) * wrap;
      uv.setX(i, arc < blank ? (arc / blank) * margin : 1 - (wrap - arc) / printArc);
    }
    const paper = surface(band, 0xffffff, 0.53, 0, texture([print], 2800, 1200));
    paper.position.y = -0.545;
    if (studio) {
      const liner = surface(band, 0xe6dbc7);
      liner.position.y = -0.545;
      liner.material.side = T.BackSide;
    }
  }
  return { root, height, ready: Promise.all(pending) };
}

type Batch = { parts: T.InstancedMesh[]; height: number };
const batches = new WeakMap<Builder, Partial<Record<BrandId, Batch>>>();
// One tap volume per product, independent of the number of instanced label,
// glass and cap meshes. Only tested on pointer release, never during motion.
const productBoxes = new WeakMap<T.Scene, T.Box3[]>();
export function productBounds(scene: T.Scene): readonly T.Box3[] {
  return productBoxes.get(scene) ?? [];
}

function place(b: Builder, id: BrandId, x: number, y: number, z: number, size: number) {
  let store = batches.get(b);
  if (!store) {
    store = {};
    batches.set(b, store);
  }
  let batch = store[id];
  if (!batch || batch.parts[0].count === 32) {
    const { root, height, ready } = buildProduct(id, false);
    void ready.catch(() => {}); // A missing image must not block the room.
    const parts = root.children.map((child) => {
      const mesh = child as T.Mesh;
      mesh.updateMatrix();
      const inst = new T.InstancedMesh(mesh.geometry, mesh.material, 32);
      inst.count = 0;
      inst.name = id + " product";
      inst.castShadow = inst.receiveShadow = true;
      inst.userData.local = mesh.matrix;
      b.scene.add(inst);
      return inst;
    });
    batch = store[id] = { parts, height };
  }
  // All shelf and counter calls follow b.at(0,0); y is the supporting surface.
  const scale = (size * (id === "ventures" ? 1.21 : 1.095)) / batch.height;
  const radius = scale * (id === "ventures" ? 425 : 1.01) + 0.055;
  const boxes = productBoxes.get(b.scene) ?? [];
  boxes.push(
    new T.Box3(
      new T.Vector3(x - radius, y, z - radius),
      new T.Vector3(x + radius, y + batch.height * scale, z + radius),
    ),
  );
  productBoxes.set(b.scene, boxes);
  const position = new T.Matrix4()
    .makeScale(scale, scale, scale)
    .setPosition(x, y + scale * (id === "ventures" ? 573 : 2.057), z);
  for (const part of batch.parts) {
    part.setMatrixAt(part.count++, position.clone().multiply(part.userData.local));
    part.instanceMatrix.needsUpdate = true;
    part.boundingSphere = null;
  }
}
export function addJar(b: Builder, x: number, y: number, z: number, size: number) {
  place(b, "ventures", x, y, z, size);
}
export function addVial(b: Builder, x: number, y: number, z: number, size: number) {
  place(b, "labs", x, y, z, size);
}

export function brandWall(b: Builder, id: string) {
  if (id !== "ventures" && id !== "labs") return;
  const jar = id === "ventures";
  const { texture, pending } = artwork(false);
  const map = texture([jar ? "tallownaise-logo.webp" : print], 1600, 320, (ctx, [image]) => {
    ctx.fillStyle = jar ? "#fff2c7" : "#f8f1e1";
    ctx.fillRect(0, 0, 1600, 320);
    if (jar) {
      ctx.fillStyle = "#fec76e";
      for (let i = 0; i < 40; i++) {
        const a = (i * tau) / 40;
        ctx.beginPath();
        ctx.moveTo(800, 160);
        for (const t of [a, a + 0.064])
          ctx.lineTo(800 + 900 * Math.cos(t), 160 + 900 * Math.sin(t));
        ctx.fill();
      }
      ctx.drawImage(image, 560, 0, 480, 320);
    } else {
      ctx.drawImage(image, 510, 72, 1080, 200, 152, 40, 1296, 240);
      for (const y of [0, 307]) ctx.drawImage(image, 0, 0, 2800, 40, 0, y, 1600, 13);
    }
  });
  const sign = new T.Mesh(new T.PlaneGeometry(6.71, 1.42), new T.MeshBasicMaterial({ map }));
  sign.position.set(0, 5.61, -6.485);
  sign.visible = false;
  b.scene.add(sign);
  void Promise.all(pending)
    .then(() => {
      sign.visible = true;
    })
    .catch(() => {});
}
