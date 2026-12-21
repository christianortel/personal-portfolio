import * as T from "three";
import { watchActivityCanvas } from "./activityGraphics";
import { Builder, release, tau, v } from "./shapes";
import { distance, grounds, radius, type Helm } from "./fishingBay.ts";
import {
  flightTime,
  isNight,
  legendaryRun,
  nibbling,
  returning,
  surging,
  species,
  giant as isGiant,
  type Cast,
  type Logbook,
  type Species,
  type Waters,
} from "./fishing.ts";

const cream = 0xfff4cf,
  red = 0xf04b3e,
  ink = 0x122b48,
  brass = 0xffb530;
function model(draw: (b: Builder) => void) {
  const group = new T.Scene();
  const b = new Builder(group, 128);
  draw(b);
  b.finish();
  return group;
}

const paints: Partial<Record<Species, number[]>> = {
  bream: [0x218588, 0xffc834, 0xfff2bc, 0xf37a32],
  snapper: [0xcb324f, 0xff7756, 0xffdea0, 0xda2d48],
  tang: [0x2052bb, 0x1ce3da, 0xd9fbd2, 0xffbf2f],
  lion: [0xb12e52, 0xff7048, 0xffedd1, 0xda2357],
  lantern: [0x392f86, 0x8264ef, 0x71f6ea, 0xeb88ff],
  sail: [0x122d72, 0x167de0, 0xedf7f3, 0x1641ac],
  shark: [0x243955, 0x63809b, 0xeafaff, 0x405976],
};

// Longitudinal rings give each species its own profile, with split faces for painted markings.
function specimen(id: Species) {
  const info = species[id],
    base = new T.Color(info.color);
  const form = "profile" in info ? info.profile : null;
  const mark = "mark" in info ? info.mark : 0;
  const [back, side, belly, fin] = paints[id] ?? [
    base.clone().multiplyScalar(0.32).getHex(),
    base.getHex(),
    base.clone().lerp(new T.Color(cream), 0.79).getHex(),
    [ink, 0x254b7c, brass, 0xf35c3c, 0x27d5cb][mark],
  ];
  const shark = isGiant(id),
    sail = id === "sail" || form === "bill",
    lion = id === "lion" || form === "spine",
    lantern = id === "lantern" || form === "deep";
  const depth = shark
    ? 0.159
    : sail
      ? 0.13
      : lantern
        ? 0.32
        : id === "tang" || form === "disc"
          ? 0.347
          : form === "swift"
            ? 0.16
            : 0.262;
  const thick = shark ? 0.14 : lantern || id === "puffer" ? 0.21 : 0.117;
  const pos: number[] = [],
    colors: number[] = [];
  const color = new T.Color();
  function tri(a: T.Vector3, b: T.Vector3, c: T.Vector3, tint: number) {
    pos.push(...a.toArray(), ...b.toArray(), ...c.toArray());
    color.setHex(tint);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  }
  const profile = [0.16, 0.26, 0.48, 0.7, 0.87, 0.97, 1, 0.98, 0.91, 0.73, 0.42, 0.045];
  const point = (i: number, j: number) => {
    const t = (j * tau) / 12;
    return v(
      i / 11 - 0.5,
      Math.cos(t) * depth * profile[i] + (shark ? (0.025 * i) / 11 : 0),
      Math.sin(t) * thick * profile[i],
    );
  };
  for (let i = 0; i < 11; i++)
    for (let j = 0; j < 12; j++) {
      const l = Math.min(j, 11 - j);
      let tint = l < 2 ? back : l >= 4 ? belly : side;
      if (id === "lion" && i % 2 === 0) tint = cream;
      if (mark === 1 && i % 3 === 1 && l < 4) tint = back;
      if (mark === 2 && l === 3 && i < 9) tint = fin;
      if (mark === 3 && l === 2 && i > 1) tint = cream;
      if (mark === 4 && (i * 3 + l) % 5 === 1 && l < 4) tint = fin;
      if (id === "bream" && i % 2 === 1 && i < 8 && l <= 2) tint = 0x225772;
      if (id === "tang" && ((l === 2 && i < 8) || (i === 8 && l < 4))) tint = 0x0b2863;
      if (sail && i % 2 === 0 && l === 2) tint = 0x59dbf6;
      tri(point(i, j), point(i + 1, j), point(i + 1, j + 1), tint);
      tri(point(i, j), point(i + 1, j + 1), point(i, j + 1), tint);
    }
  for (const s of [-1, 1]) {
    const tip = v(shark && s > 0 ? -0.82 : -0.73, s * (shark && s > 0 ? 0.325 : 0.211), 0);
    tri(v(-0.445, 0, 0), tip, v(-0.65, 0, 0), fin);
    tri(v(-0.445, 0, 0), tip, v(-0.54, 0.096 * s, 0), side);
    tri(
      v(0.12, 0, s * thick),
      v(-0.19, -0.21, s * (shark ? 0.39 : 0.21)),
      v(-0.04, -0.09, s * thick),
      fin,
    );
    tri(
      v(-0.19, -depth * 0.5, 0),
      v(-0.37, -depth * 0.99, s * 0.065),
      v(-0.12, -depth * 0.76, 0),
      fin,
    );
  }
  if (lion || sail) {
    for (let i = 0; i < 11; i++) {
      const root = v(-0.37 + i * 0.05, 0, 0);
      const tip = v(root.x - 0.17, depth + 0.12 + i * 0.017, 0);
      tri(root, tip, v(root.x + 0.096, depth * 0.5, 0), i % 2 ? fin : side);
      if (sail) tri(root, tip, v(tip.x + 0.052, tip.y + 0.017, 0), i % 2 ? fin : side);
    }
  } else {
    tri(
      v(0.082, depth * 0.8, 0),
      v(-0.085, depth + (shark ? 0.231 : 0.112), 0),
      v(-0.22, depth * 0.55, 0),
      fin,
    );
    tri(v(-0.27, 0, 0), v(-0.405, depth * 0.85, 0), v(-0.34, 0, 0), back);
  }
  const group = model((b) => {
    if (form === "hammer") b.box(side, 0.36, 0.044, 0, 0.18, 0.13, 0.72);
    for (const s of [-1, 1]) {
      const radius = shark ? 0.026 : lantern ? 0.098 : 0.058;
      const z = s * (form === "hammer" ? 0.36 : thick * 0.77);
      b.shape(
        "ball",
        shark ? cream : 0xffd979,
        0.288,
        depth * 0.31,
        z,
        radius * 2.2,
        radius * 2.2,
        radius * 1.25,
      );
      b.shape(
        "ball",
        0x081b31,
        0.298,
        depth * 0.31,
        z + s * radius * 0.39,
        radius * 1.76,
        radius * 1.76,
        radius * 0.94,
      );
      b.shape(
        "ball",
        0xffffff,
        0.298 + radius * 0.25,
        depth * 0.31 + radius * 0.28,
        z + s * radius * 0.81,
        radius * 0.56,
        radius * 0.56,
        radius * 0.29,
      );
      b.beam(ink, v(0.49, -0.008, 0), v(0.34, -depth * 0.25, s * thick * 0.66), 0.008);
      if (shark)
        for (let i = 0; i < 4; i++)
          b.beam(
            ink,
            v(0.17 - i * 0.027, 0.053, s * 0.138),
            v(0.15 - i * 0.027, -0.025, s * 0.135),
            0.005,
          );
      if (lantern || id === "snapper" || mark === 4)
        for (let i = 0; i < 6; i++)
          b.shape(
            "ball",
            lantern ? 0x8affee : id === "snapper" ? brass : back,
            -0.25 + i * 0.07,
            0.06 * Math.sin(i),
            s * thick * profile[3 + i],
            0.039,
            0.039,
            0.021,
          );
      if (shark)
        for (let i = 0; i < 6; i++)
          b.shape(
            "tip",
            cream,
            0.366 + i * 0.017,
            -0.02,
            s * (0.085 - i * 0.011),
            0.02,
            0.048,
            0.02,
          );
    }
    if (sail) b.shape("tip", ink, 0.613, 0, 0, 0.046, 0.39, 0.046, 0, 0, -Math.PI / 2);
    if (lantern) {
      b.beam(fin, v(0.19, 0.23, 0), v(0.26, 0.48, 0), 0.013);
      b.beam(fin, v(0.26, 0.48, 0), v(0.47, 0.39, 0), 0.013);
      b.shape("ball", 0x96fff1, 0.47, 0.39, 0, 0.13, 0.13, 0.13);
    }
  });
  const g = new T.BufferGeometry();
  const xyz = new T.Float32BufferAttribute(pos, 3).setUsage(T.DynamicDrawUsage);
  g.setAttribute("position", xyz);
  g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  group.add(new T.Mesh(g, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })));
  return {
    group,
    swim(t: number) {
      for (let i = 0; i < pos.length; i += 3) {
        const x = pos[i];
        if (x < 0) xyz.setZ(i / 3, pos[i + 2] + 0.34 * x * x * Math.sin(t + x * 4));
      }
      xyz.needsUpdate = true;
    },
  };
}

function coast() {
  return model((b) => {
    for (let i = -23; i <= 23; i++) {
      const h = 3 + Math.sin(i * 0.48) * 2 + Math.cos(i * 0.84);
      b.shape(
        "leaf",
        i % 2 ? 0x549d96 : 0x479792,
        i * 4,
        -1,
        -49 + Math.cos(i) * 3,
        16,
        h * 2.3 + 1,
        14,
      );
      if (i > -2 || i < -14) continue;
      const height = 3 + ((i * i * 17) % 13) * 0.7;
      const x = i * 2.35 + 1.7;
      const paint = [0xff9273, 0xffd37d, 0x93e9da, 0x87b4eb][-i % 4];
      b.box(paint, x, height / 2, -34, 2.24, height, 3.6);
      b.box(cream, x, height, -34, 2.38, 0.31, 3.7);
      for (let j = 1; j < height - 0.25; j += 1.1)
        b.box((j + i) % 3 === 0 ? cream : 0x3776a0, x, j, -32.16, 1.77, 0.56, 0.12);
      b.box(cream, x, height + 0.36, -34, 1.32, 0.58, 2);
    }
    b.box(0xce9b71, -15, 0, -29, 27, 1.3, 4);
    for (let i = 0; i < 16; i++) {
      b.shape(
        "leaf",
        i % 3 ? 0x148a69 : 0x7eba54,
        -3 - i * 1.55,
        1.18,
        -28,
        2.3,
        2 + Math.sin(i),
        2,
      );
    }
    b.at(7.1, -18);
    b.shape("leaf", 0x596e77, 0, -0.6, 0, 8, 3.7, 5);
    b.shape("leaf", 0x98c841, 0, 0.52, 0, 6.9, 1.9, 4.4);
    for (let i = 0; i < 5; i++)
      b.shape("taper", i % 2 ? red : cream, 0, 1.68 + i * 0.9, 0, 2 - i * 0.19, 0.94, 2 - i * 0.19);
    b.post(ink, 0, 5.8, 0, 0.94, 0.19);
    b.post(0xffd954, 0, 6.27, 0, 0.56, 0.84);
    for (let i = 0; i < 8; i++)
      b.post(
        ink,
        Math.sin((i * tau) / 8) * 0.59,
        6.25,
        Math.cos((i * tau) / 8) * 0.59,
        0.055,
        0.88,
      );
    b.shape("tip", red, 0, 7, 0, 1.86, 0.84, 1.86);
    b.post(ink, 0, 7.5, 0, 0.05, 0.43);
    for (let i = 0; i < 3; i++) {
      b.box(ink, 0, 2.12 + i * 1.29, 0.93 - i * 0.15, 0.33, 0.53, 0.19);
    }
    b.box(cream, 1.72, 1.78, 0, 1.62, 1.66, 1.43);
    b.shape("gable", red, 1.72, 2.9, 0, 2, 0.82, 1.78);
    for (let i = 0; i < 7; i++) {
      const x = 3.4 + i * 1.8;
      b.shape("leaf", 0x536673, x, -0.4, -0.4, 4, 3, 4);
      b.shape("tip", 0x16705c, x, 2, -0.4, 2.7, 2.8 + (i % 3), 2.7);
    }
  });
}
function deck(boat: boolean) {
  return model((b) => {
    if (boat) {
      for (let i = 0; i < 9; i++) {
        const z = 1.79 + i * 0.19,
          w = 0.44 + i * 0.37;
        b.box(i % 2 ? 0xda8650 : 0xecac66, 0, 0.36, z, w, 0.12, 0.183);
      }
      for (const s of [-1, 1]) {
        b.beam(cream, v(0, 0.42, 1.62), v(1.71 * s, 0.42, 3.35), 0.145);
        b.beam(red, v(0, 0.53, 1.62), v(1.71 * s, 0.53, 3.35), 0.057);
        b.beam(cream, v(0, 0.87, 1.62), v(1.71 * s, 0.87, 3.35), 0.026);
        for (let j = 0; j < 4; j++) b.post(cream, s * j * 0.49, 0.68, 1.62 + j * 0.49, 0.029, 0.4);
      }
      b.post(ink, 0, 0.5, 1.96, 0.12, 0.18);
    } else {
      // Dockside bait pail, spare float and a coil of line.
      b.post(ink, -1.24, 0.61, 2.72, 0.246, 0.49);
      b.post(0x238c9a, -1.24, 0.62, 2.72, 0.251, 0.42);
      b.post(cream, -1.24, 0.83, 2.72, 0.27, 0.052);
      b.post(0x1b546f, -1.24, 0.86, 2.72, 0.228, 0.018);
      b.shape("ball", red, -1.31, 0.88, 2.69, 0.12, 0.12, 0.12);
      b.beam(brass, v(-1.49, 0.76, 2.72), v(-1.24, 1.14, 2.72), 0.012);
      b.beam(brass, v(-1.24, 1.14, 2.72), v(-0.99, 0.76, 2.72), 0.012);
      for (let i = 0; i < 3; i++)
        b.shape("ring", cream, -0.82, 0.39 + i * 0.046, 2.64, 0.34, 0.34, 0.36, Math.PI / 2);
      for (let i = 0; i < 10; i++) {
        b.box([0xcb7b49, 0xe99854, 0xe1a165][i % 3], 0, 0.26, 2.47 + i * 0.285, 9, 0.21, 0.271);
        for (const x of [-2.45, -0.82, 0.82, 2.45])
          b.post(0x744334, x, 0.37, 2.47 + i * 0.285, 0.022, 0.01);
      }
      for (const s of [-1, 1]) {
        b.post(0x925035, s * 1.85, 0.36, 2.42, 0.186, 1.46);
        b.post(0xe49654, s * 1.85, 1.1, 2.42, 0.158, 0.019);
        for (let i = 0; i < 3; i++) b.post(cream, s * 1.85, 0.71 + i * 0.07, 2.42, 0.208, 0.06);
        for (let i = 0; i < 8; i++) {
          const p = (n: number) =>
            v(s * (1.85 + n * 0.28), 0.79 - 0.29 * Math.sin((n * Math.PI) / 8), 2.42);
          b.beam(cream, p(i), p(i + 1), 0.042);
        }
      }
    }
  });
}

const noise = `
float hash(vec2 p){
 vec3 q=fract(vec3(p.xyx)*.1031);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
}
float n(vec2 p){
 vec2 a=floor(p),f=fract(p);
 f=f*f*(3.-2.*f);
 return mix(mix(hash(a),hash(a+vec2(1.,0.)),f.x),
            mix(hash(a+vec2(0.,1.)),hash(a+1.),f.x),f.y);
}
`;
const skyFragment = `
varying vec2 uvp;
uniform float aspect,t,night,rain,tank,horizon,dusk;
${noise}
void main(){
 vec2 p=vec2((uvp.x-.5)*aspect,uvp.y-horizon);
 if(tank>.5){
   float shaft=uvp.y*.82+0.18;
   float x=(p.x+.3*uvp.y)/(1.6-uvp.y);
   vec3 c=mix(vec3(.026,.068,.19),vec3(.0,.45,.58),pow(uvp.y,1.7));
   c+=vec3(.12,.56,.59)*shaft*shaft*(n(vec2(11.*x,t*.06))*.59+n(vec2(45.*x,-t*.11))*.3);
   c+=vec3(.3,.86,.88)*smoothstep(.68,.93,n(vec2(p.x*16.,uvp.y*83.-t*.5)))*pow(uvp.y,13.);
   gl_FragColor=vec4(c,1.);
   return;
 }
 if(p.y<0.){gl_FragColor=vec4(mix(vec3(.14,.92,.85),vec3(.11,.49,.67),night),1.);return;}
 float y=clamp(p.y/(1.-horizon),0.,1.);
 vec3 hi=mix(vec3(.12,.69,.95),vec3(.36,.31,.69),dusk);
 vec3 lo=mix(vec3(1.,.96,.79),vec3(1.,.49,.29),dusk);
 vec3 c=mix(lo,hi,pow(y,.69));
 c=mix(c,mix(vec3(.23,.37,.55),vec3(.036,.055,.21),y),night);
 c=mix(c,mix(vec3(.69,.81,.85),vec3(.28,.41,.55),y)* (1.-.55*night),rain*.8);
 float star=step(.993,hash(floor(p*154.)))*smoothstep(.19,.0+1.,y);
 c+=night*star*(.7+.25*sin(t*2.+p.x*190.));
 float sun=length(p-vec2(.115*min(aspect,1.7),.123));
 c+=vec3(.95,.56,.19)*exp(-sun*16.)*(1.-night*.75);
 c=mix(c,mix(vec3(1.,1.,.84),vec3(.73,.99,1.),night),1.-smoothstep(.044,.046,sun));
 vec2 cloud=p*vec2(4.,17.)+vec2(t*.034,0.);
 float vapor=n(cloud)*.7+.3*n(cloud*2.3);
 c=mix(c,mix(vec3(1.,.99,.92),vec3(.49,.56,.78),night),
       smoothstep(.54,.57,vapor)*(.56+.24*smoothstep(.65,.68,vapor))*(1.-night*.65));
 gl_FragColor=vec4(c,1.);
}`;
const seaFragment = `
uniform float t,night,rain,aspect,dusk;
uniform vec2 course;
uniform vec3 habitat;
uniform float proximity, throttle;
varying vec3 world;
varying vec4 clip;
${noise}
void main(){
 vec2 p=world.xz+course;
 float dist=max(0.,5.7-world.z);
 float farSea=smoothstep(4.,24.,dist);
 float a=n(p*vec2(1.1,3.2)+vec2(.65,-.49)*t);
 float wave=n(p*vec2(2.7,12.)+vec2(.29,.94)*t+3.*a);
 float fine=n(p*vec2(7.,32.)-vec2(.82,1.4)*t);
 float light=.5*a+.38*wave+.12*fine;
 vec3 c=mix(vec3(.055,.92,.81),vec3(.016,.42,.72),farSea);
 c=mix(c,habitat,proximity*(1.-farSea)*.72);
 c=mix(c,vec3(.11,.51,.59),rain*.61);
 c=mix(c,vec3(.065,.15,.35)+vec3(.0,.36,.38)*(1.-farSea),night*.9);
 c+=vec3(.28,.24,.22)*(light-.52);
 c+=vec3(.12,.19,.18)*smoothstep(.53,.57,light);
 float sx=.5*aspect*clip.x/clip.w;
 float path=abs(sx-.115*min(aspect,1.7));
 float sparkle=smoothstep(.72,.77,light)+smoothstep(.89,.95,wave);
 vec3 glow=mix(vec3(1.,.95,.66),vec3(.41,.85,1.),night);
 glow=mix(glow,vec3(1.,.61,.36),dusk);
 float reflection=exp(-path*13.)*(.92-.55*rain);
 c=mix(c,glow,reflection*(.22+.86*smoothstep(.44,.61,light)));
 c+=sparkle*(.41+reflection)*(1.-.48*night)*vec3(.83,1.,1.);
 c+=smoothstep(.78,.84,fine)*vec3(.27,.47,.43)*(1.-farSea);
 float bow=abs(world.x)-max(0.,world.z-1.12)*.96;
 c+=throttle*vec3(.65,.88,.91)*(1.-smoothstep(.04,.55,abs(bow+.25*(wave-.5))))*
    smoothstep(.95,1.7,world.z)*(.22+light);
 c=mix(c,vec3(.84,.99,1.),.6*smoothstep(24.,60.,dist)*(1.-.75*night));
 gl_FragColor=vec4(c,clamp(.49+.49*farSea+sparkle*.22,.48,1.));
}`;

function reef() {
  return model((b) => {
    for (let i = -26; i <= 26; i++) {
      const x = i * 0.45,
        z = -4 + ((i * i) % 7) * 0.28;
      const y = -3.2 + Math.min(1.4, Math.abs(i) * 0.09);
      b.shape("leaf", i % 2 ? 0x184368 : 0x275374, x, y, z, 1.74, 1.85, 1.82);
      const tint = [0xf36864, 0xffac4c, 0x8967f5, 0x00b996, 0x26ccbb][Math.abs(i % 5)];
      if (i % 2) {
        for (let j = 0; j < 5; j++) {
          const h = 0.64 + 0.57 * Math.cos(j + i * 3);
          b.shape(
            "leaf",
            tint,
            x + (j - 2) * 0.093,
            y + 0.75 + h / 2,
            z,
            0.15,
            h * 1.87,
            0.17,
            0,
            0,
            (2 - j) * 0.31,
          );
        }
      } else {
        for (let j = 0; j < 3; j++) {
          const base = v(x + 0.12 * j, y + 0.36, z + 0.22 * j),
            top = base.clone().add(v(0.21 * j - 0.23, 0.97 + 0.22 * Math.sin(i + j), 0));
          b.beam(tint, base, top, 0.057);
          b.beam(tint, base.lerp(top, 0.62), top.clone().add(v(0.22, -0.12, 0)), 0.041);
          b.shape("ball", 0xffcb88, top.x, top.y, top.z, 0.12, 0.11, 0.12);
        }
      }
    }
  });
}

function pole() {
  const stick = model((b) => {
    b.post(0x9e4f31, 0, 0.32, 0, 0.054, 0.64);
    b.post(ink, 0, 0.06, 0, 0.062, 0.094);
    b.post(ink, 0, 0.46, 0, 0.06, 0.19);
    b.post(brass, 0, 0.64, 0, 0.057, 0.057);
    b.box(ink, 0, 0.44, 0.087, 0.08, 0.067, 0.18);
    b.shape("post", ink, 0, 0.45, 0.192, 0.29, 0.18, 0.29, 0, 0, Math.PI / 2);
    b.shape("post", brass, 0, 0.45, 0.192, 0.237, 0.205, 0.237, 0, 0, Math.PI / 2);
    b.shape("post", red, 0, 0.45, 0.192, 0.145, 0.22, 0.145, 0, 0, Math.PI / 2);
    for (let i = 0; i < 7; i++) {
      const y = 0.64 + i * 0.36;
      const r = 0.038 - i * 0.004;
      b.post(i % 2 ? ink : 0xe14936, 0, y + 0.18, 0, r, 0.36);
      b.post(cream, 0, y + 0.34, 0, r + 0.002, 0.036);
      b.shape("ring", ink, 0, y + 0.36, 0.052, 0.089, 0.089, 0.089, Math.PI / 2);
    }
  });
  const crank = model((b) => {
    b.post(ink, -0.127, 0.072, 0, 0.019, 0.18);
    b.shape("post", brass, -0.189, 0.15, 0, 0.059, 0.145, 0.059, 0, 0, Math.PI / 2);
  });
  crank.position.set(0, 0.45, 0.192);
  stick.add(crank);
  return { stick, crank };
}

function channel() {
  return model((b) => {
    for (const side of [-1, 1]) {
      const x = side * 3.7,
        z = side > 0 ? -9 : -12;
      const paint = side < 0 ? 0x26ac83 : red;
      b.post(ink, x, 0, z, 0.49, 0.34);
      b.post(paint, x, 0.27, z, 0.32, 0.42);
      b.post(cream, x, 0.34, z, 0.33, 0.11);
      b.post(ink, x, 0.71, z, 0.06, 0.59);
      b.shape("ball", paint, x, 1, z, 0.23, 0.23, 0.23);
    }
  });
}

function trawler() {
  return model((b) => {
    b.shape("ball", ink, 0, 0.08, 0, 4.18, 1.06, 1.44);
    b.box(red, 0, 0.36, 0, 3.78, 0.28, 1.43);
    b.box(cream, 0, 0.55, 0, 3.95, 0.13, 1.53);
    b.box(cream, 0.61, 1.12, 0, 1.39, 1.09, 1.26);
    for (let i = 0; i < 3; i++) b.box(0x246289, 0.21 + i * 0.42, 1.27, 0.64, 0.33, 0.45, 0.03);
    b.box(red, 0.61, 1.71, 0, 1.57, 0.15, 1.39);
    b.post(ink, 0.55, 2.25, 0, 0.04, 1.12);
    b.box(brass, 0.26, 2.65, 0, 0.61, 0.28, 0.03);
    b.beam(ink, v(-0.3, 0.61, 0), v(-1.4, 2.41, 0), 0.045);
    b.beam(ink, v(-1.4, 2.41, 0), v(-1.4, 1, 0), 0.019);
    b.box(0xc8914c, -1.4, 0.83, 0, 0.61, 0.44, 0.86);
    for (const side of [-1, 1])
      b.box(0xbcf5e8, -2.51, 0.067, side * 0.67, 3.24, 0.039, 0.14, side * 0.19);
  });
}

type SceneState = {
  waters: Waters;
  helm: boolean;
  vessel: Helm;
  cast: Cast;
  book: Logbook;
  tank: boolean;
  focus: Species | null;
};

export function createFishingScene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.045, 130);
  const slope = Math.tan((27 * Math.PI) / 180);
  const daylight = new T.HemisphereLight(0xfff9f0, 0xafccea, 1.82);
  const sun = new T.DirectionalLight(0xffedc4, 2.08);
  sun.position.set(6, 9, 4);
  scene.add(camera, daylight, sun);
  const uniforms = {
    t: { value: 0 },
    night: { value: 0 },
    rain: { value: 0 },
    tank: { value: 0 },
    aspect: { value: 1 },
    horizon: { value: 0 },
    dusk: { value: 0 },
    course: { value: new T.Vector2() },
    habitat: { value: new T.Vector3() },
    proximity: { value: 0 },
    throttle: { value: 0 },
  };
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: skyFragment,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -20;
  const sea = new T.Mesh(
    new T.PlaneGeometry(150, 80, 150, 110).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: true,
      fragmentShader: seaFragment,
      vertexShader: `
   uniform float t,rain;
   uniform vec2 course;
   varying vec3 world;
   varying vec4 clip;
   void main(){
     world=(modelMatrix*vec4(position,1.)).xyz;
     vec2 p=world.xz+course;
     world.y=(sin(p.x*2.1+t*1.67+p.y)*.033+cos(p.y*3.1-t*2.1)*.026)*(1.+rain*.6);
     clip=projectionMatrix*viewMatrix*vec4(world,1.);
     gl_Position=clip;
   }`,
    }),
  );
  sea.position.z = -33;
  sea.renderOrder = -2;
  const harbor = new T.Group(),
    shore = coast(),
    pier = deck(false),
    boat = deck(true),
    coral = reef();
  const { stick, crank } = pole();
  const float = model((b) => {
    b.post(ink, 0, 0.18, 0, 0.018, 0.42);
    b.post(brass, 0, 0.369, 0, 0.033, 0.085);
    b.shape("ball", cream, 0, 0.045, 0, 0.255, 0.275, 0.255);
    b.shape("ball", red, 0, 0.123, 0, 0.246, 0.232, 0.246);
    b.post(ink, 0, 0.08, 0, 0.132, 0.027);
  });
  const ring = new T.Mesh(
    new T.RingGeometry(0.958, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xe0ffff,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  const ripples = [ring, ring.clone()];
  ripples[1].material = ring.material.clone();
  const thread = new T.BufferGeometry();
  const dots = new T.BufferAttribute(new Float32Array(21 * 3), 3).setUsage(T.DynamicDrawUsage);
  thread.setAttribute("position", dots);
  const string = new T.Line(
    thread,
    new T.LineBasicMaterial({ color: 0xfffadc, transparent: true, opacity: 0.84 }),
  );
  string.frustumCulled = false;
  const buoys = channel(),
    cutter = trawler();
  harbor.add(shore, sea, pier, boat, stick, float, string, buoys, cutter, ...ripples);
  scene.add(sky, harbor, coral);
  // Build specimens on demand. Bound the background school even for a full journal.
  const fish = new Map<Species, ReturnType<typeof specimen>>();
  let visible: Species[] = [];
  let featured: Species | null = null;
  let gallery = false,
    schoolLimit = 0;
  function exhibit(id: Species | null, tank: boolean, book: Logbook) {
    const limit = eco ? 3 : 5;
    if (featured === id && gallery === tank && schoolLimit === limit) return;
    schoolLimit = limit;
    featured = id;
    gallery = tank;
    for (const key of visible) fish.get(key)!.group.visible = false;
    visible = id ? [id] : [];
    if (id && tank) {
      const all = Object.keys(book.records) as Species[];
      const index = all.indexOf(id);
      for (let i = 1; i < Math.min(limit, all.length); i++)
        visible.push(all[(index + i) % all.length]);
    }
    for (const key of visible) {
      if (!fish.has(key)) {
        const f = specimen(key);
        fish.set(key, f);
        scene.add(f.group);
      }
      fish.get(key)!.group.visible = true;
    }
  }
  const shadows = Array.from({ length: 9 }, () => {
    const shadow = model((b) => {
      b.shape("ball", 0x042540, 0, 0, 0, 0.99, 0.15, 0.35);
      b.shape("tip", 0x042540, -0.51, 0, 0, 0.39, 0.36, 0.39, 0, 0, -Math.PI / 2);
      b.shape("bud", 0x042540, -0.04, 0, 0, 0.27, 0.06, 0.46);
    });
    harbor.add(shadow);
    return shadow;
  });
  const particles = new T.InstancedMesh(
    new T.SphereGeometry(1, 5, 4),
    new T.MeshBasicMaterial({
      color: 0xcaefff,
      transparent: true,
      opacity: 0.47,
      depthWrite: false,
    }),
    220,
  );
  particles.frustumCulled = false;
  particles.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(particles);
  const matrix = new T.Matrix4(),
    tip = v(0, 0, 0),
    p = v(0, 0, 0),
    up = v(0, 1, 0);
  let time = 0,
    remaining = 0,
    shown = false,
    eco = false,
    current: SceneState | undefined;
  function resize(w: number, h: number, dpr: number, battery: boolean) {
    eco = battery;
    camera.aspect = uniforms.aspect.value = w / h;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(w, h, dpr);
  }
  const stop = watchActivityCanvas(canvas, resize, (visible) => {
    shown = visible;
    remaining = 0;
    // Reframe the last cast or exhibit behind an open journal without ticking it.
    if (shown && current) draw(current);
  });
  // Fishing owns its simulation loop. Throttle only presentation, not input or bite timing.
  let presented = 0;
  let swimPhase = 0;
  let ripplePhase = 0;
  function render(dt: number, state: SceneState) {
    if (!shown || document.hidden) return;
    presented += dt;
    time += dt;
    // Integrate speed changes so a run never jumps the fin or ripple animation.
    const c = state.cast;
    const fighting = c.phase === "fight";
    swimPhase += dt * (fighting ? (surging(c) ? 20 : returning(c) ? 9 : 14) : 4.8);
    ripplePhase += dt * (fighting || c.phase === "bite" ? 1.74 : nibbling(c) ? 1.2 : 0.65);
    if (state.cast.phase === "fight" && state.cast.held) crank.rotation.x += dt * 17;
    remaining -= dt;
    if (dt && remaining > 0.0005) return;
    const interval = 1 / (eco ? 30 : 60);
    if (dt) stop.sample(presented * 1000, interval * 1000);
    presented = 0;
    remaining = Math.max(interval * 0.5, Math.min(interval, remaining + interval));
    current = state;
    draw(state);
  }
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function draw({ waters, book, cast: c, tank, focus, helm, vessel }: SceneState) {
    const t = time,
      a = camera.aspect,
      width = Math.min(1.42, a);
    const night = isNight(waters.hour),
      wet = waters.rain;
    const pitch = tank
      ? 0
      : 0.225 + (waters.boat && !reduced.matches ? Math.sin(t * 1.32) * 0.007 : 0);
    camera.position.set(0, tank ? 0 : 2.6, 5.7);
    camera.rotation.x = -pitch;
    uniforms.t.value = t;
    uniforms.horizon.value = 0.5 + Math.tan(pitch) / (2 * slope);
    uniforms.rain.value = Number(wet);
    uniforms.night.value = Number(night);
    uniforms.tank.value = Number(tank);
    uniforms.dusk.value = Number(!night && (waters.hour < 8 || waters.hour >= 17));
    daylight.intensity = tank ? 2 : night ? 1.21 : 1.82;
    sun.intensity = tank ? 2.17 : night ? 0.71 : wet ? 1.51 : 2.08;
    sun.color.setHex(tank || night ? 0xbdeeff : 0xffedc4);
    harbor.visible = !tank;
    coral.visible = tank;
    const landed = c.phase === "landed",
      fighting = c.phase === "fight",
      bite = c.phase === "bite";
    const idle = c.phase === "ready" || c.phase === "lost" || c.phase === "power";
    const flight = c.phase === "flight" ? c.age / flightTime : idle ? 0 : 1;
    if (!tank) {
      const east = waters.boat ? vessel.x - 50 : 0;
      const north = waters.boat ? 65 - vessel.y : 0;
      const underway = helm && vessel.moving && !reduced.matches;
      uniforms.course.value.set(east * 0.36, -north * 0.36);
      uniforms.throttle.value = Number(underway);
      const habitat = waters.ground;
      uniforms.proximity.value = habitat
        ? Math.min(1, (radius - distance(vessel, grounds[habitat])) / 5)
        : 0;
      if (habitat === "reef") uniforms.habitat.value.set(0.08, 0.91, 0.55);
      if (habitat === "bank") uniforms.habitat.value.set(0.36, 0.86, 0.8);
      if (habitat === "trench") uniforms.habitat.value.set(0.09, 0.17, 0.6);
      pier.visible = !waters.boat;
      boat.visible = waters.boat;
      boat.position.y = reduced.matches ? 0 : 0.04 * Math.sin(t * 1.55) + (underway ? 0.05 : 0);
      boat.rotation.z = reduced.matches
        ? 0
        : 0.026 * Math.cos(t * 1.53) - (underway ? Math.sin(vessel.heading) * 0.06 : 0);
      // Keep the lighthouse inside the portrait crop.
      shore.position.x = Math.min(0, Math.max(-5.1, 7.1 * a - 7.1)) - east * 0.42;
      shore.position.z = waters.boat ? -21 + north * 0.29 : 0;
      buoys.position.x = -east * 0.25;
      buoys.position.z = -north * 0.16;
      buoys.position.y = Math.sin(t * 1.67) * 0.048;
      buoys.rotation.z = Math.sin(t * 1.15) * 0.008;
      cutter.position.set(
        -3.8 + Math.sin(t * 0.09) * 3.8 - east * 0.31,
        0.12 + Math.sin(t * 1.67) * 0.059,
        waters.boat ? -18 - north * 0.14 : -14,
      );
      cutter.rotation.z = Math.sin(t * 1.41) * 0.031;
      cutter.rotation.y = Math.PI * (0.5 - 0.5 * Math.tanh(9 * Math.cos(t * 0.09)));
      const pull = fighting ? c.tension : 0,
        jerk = bite ? Math.sin(t * 24) : nibbling(c) ? -0.48 * Math.abs(Math.sin(t * 13)) : 0;
      stick.visible = float.visible = string.visible = !landed && !helm;
      stick.position.set(1.02 * width, 0.17, 3.08);
      const castMotion = c.phase === "flight" ? Math.sin(flight * Math.PI) : 0;
      p.set(
        -0.57 * width,
        1.98 +
          0.32 * pull +
          0.48 * (idle ? c.power : 0) -
          0.51 * castMotion +
          0.049 * Math.sin(t * 2) +
          jerk * 0.087,
        -2.72,
      ).normalize();
      stick.quaternion.setFromUnitVectors(up, p);
      tip.set(0, 3.16, 0.052).applyQuaternion(stick.quaternion).add(stick.position);
      const run = fighting ? Math.sin(t * 3.4) * Math.min(0.89, a * 1.28) : 0;
      const z =
        (waters.boat ? -1.45 : 0.34) -
        (1.91 + 4.95 * c.power) * flight +
        c.progress * (2.56 + 3.6 * c.power);
      float.position.set(
        -0.32 * width + run + Math.sin(t * 1.64) * 0.057,
        0.049 +
          0.046 * Math.sin(t * 3.46) +
          Math.sin(flight * Math.PI) * 1.72 +
          jerk * 0.16 -
          (bite || fighting ? 0.102 : 0),
        z,
      );
      float.rotation.z = 0.09 * Math.sin(t * 2.32) + run * 0.31;
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        p.copy(tip).lerp(float.position, u);
        p.y += u * 0.33 - Math.sin(u * Math.PI) * (fighting ? 0.025 : 0.24);
        dots.setXYZ(i, p.x, p.y, p.z);
      }
      dots.needsUpdate = true;
      ripples.forEach((r, i) => {
        const fraction = (ripplePhase + i * 0.5) % 1;
        r.visible = !landed && !helm && (flight >= 1 || idle);
        r.position.copy(float.position);
        r.position.y = 0.074;
        r.scale.setScalar(0.14 + fraction * (bite || fighting ? 1 : 0.59));
        r.material.opacity = (1 - fraction) * 0.85;
      });
      shadows.forEach((s, i) => {
        s.visible = !helm && (!eco || i < 5);
        if (!s.visible) return;
        const angle = t * (0.21 + 0.012 * i) + i * 2.31;
        s.position.set(
          Math.sin(angle) * width * (1.3 + i * 0.29),
          -0.15 - i * 0.025,
          -1.12 - i * 0.84 + Math.cos(angle) * 1.27,
        );
        s.rotation.y =
          Math.atan2(1.27 * Math.sin(angle), Math.cos(angle) * width * (1.3 + i * 0.29)) +
          0.14 * Math.cos(t * 5 + i);
        s.scale.setScalar(0.77 + (i % 3) * 0.25);
      });
    }
    exhibit(tank ? focus : !idle && !c.quiet && flight >= 1 ? c.fish : null, tank, book);
    let slot = 0;
    for (const id of visible) {
      const f = fish.get(id)!;
      const hero = tank ? id === focus : landed && c.fish === id;
      const group = f.group,
        giant = isGiant(id);
      f.swim(swimPhase + slot);
      if (hero) {
        const scale = Math.min(giant ? 2.12 : 1.8, a * (giant ? 1.84 : 1.89));
        group.position
          .set(
            scale * (giant ? 0.15 : id === "sail" || id === "marlin" || id === "sword" ? 0 : 0.1),
            (tank ? 0.16 : 0.26) + 0.055 * Math.sin(t * 1.86),
            -3.4,
          )
          .applyQuaternion(camera.quaternion)
          .add(camera.position);
        group.rotation.set(
          -pitch + 0.08 * Math.cos(t),
          0.43 * Math.sin(t * 0.93),
          0.051 * Math.sin(t * 1.38),
          "YXZ",
        );
        group.scale.setScalar(scale * (tank ? 1 : Math.min(1, 0.42 + c.age * 2.4)));
      } else if (tank) {
        const row = slot % 2 ? 1 : -1;
        const angle = t * (0.39 + 0.065 * slot) + slot * 2.78;
        group.position.set(
          Math.sin(angle) * a * 2.16,
          row * (1.65 + 0.35 * Math.sin(angle * 2)) + 0.22,
          -0.35 - slot * 0.43 + Math.cos(angle) * 0.48,
        );
        group.rotation.set(
          0,
          Math.atan2(0.38 * Math.sin(angle), Math.cos(angle)),
          0.09 * Math.sin(t + slot),
        );
        group.scale.setScalar(Math.min(1, a * 1.23) * (giant ? 1.86 : 1.02));
        slot++;
      } else {
        const breach = fighting && legendaryRun(c) && !reduced.matches;
        const approach = c.phase === "waiting" ? 1 - c.age / c.wait : 0;
        group.position.copy(float.position);
        group.position.x -= approach * 4.6 * width;
        group.position.z -= approach * 1.39 + 0.17;
        group.position.y =
          (giant ? -0.12 : -0.185) +
          (fighting ? (breach ? 1.1 : 0.4) * Math.max(0, Math.sin(t * 4.2)) : 0);
        group.rotation.set(
          0,
          fighting ? Math.cos(t * 3.4) * 1.28 : 0.21,
          fighting ? Math.sin(t * 4.2) * 0.29 : 0,
        );
        group.scale.setScalar(Math.min(giant ? 3.59 : 1.28, a * (giant ? 5 : 2.78)));
      }
    }
    particles.visible = tank || wet;
    if (particles.visible) {
      particles.count = (tank ? 88 : 220) / (eco ? 2 : 1);
      for (let i = 0; i < particles.count; i++) {
        const d = 1 + ((i * 2.167) % 7);
        const x = (((i * 0.61803) % 1) - 0.5) * a * d;
        const y = (((i * 0.382 + t * (tank ? 0.066 : 1.64)) % 1) - 0.5) * d * 1.24;
        const size = d * (0.0012 + (i % 5) * 0.00048);
        if (tank)
          matrix.makeScale(size, size, size).setPosition(x + Math.cos(t + i) * 0.052, y, 5.7 - d);
        else matrix.makeScale(0.003, d * 0.013, 0.003).setPosition(x, -y + 1.65, 5.7 - d);
        particles.setMatrixAt(i, matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
    }
    renderer.render(scene, camera);
  }
  return {
    render,
    dispose() {
      shown = false;
      current = undefined;
      stop();
      release(scene);
      thread.dispose();
      string.material.dispose();
      renderer.dispose();
    },
  };
}
