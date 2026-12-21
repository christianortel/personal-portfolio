import * as THREE from "./media/three.module.min.js";

// A curved sheet with a rolled edge, secondary filaments and ballistic
// spray. Parameterize the whole motion by scroll distance so it reverses
// exactly, including every drop. Coordinates are in half-screen heights.
const vertexShader = /* glsl */ `
  uniform float aspect, portrait, phase, burst;
  attribute vec4 seed;
  varying vec3 normalView, point;
  varying vec2 coord;
  varying float strength;

  const float tau = 6.283185;

  vec3 flow(float t, float arm) {
    float a = t*tau;
    if (burst < .5) {
      float x = (2.*t-1.) * (aspect+.38);
      float y = .485*tanh(13.*(t-.5)+phase*2.) + .095*sin(2.9*a+.6*arm+phase*3.);
      y += .042*arm-.018 + .13*cos(1.5*a+.5*arm+1.5)*sin(a);
      y *= mix(1., .68, portrait);
      return vec3(x, y + phase*1.15*(t-.5), .2*cos(a));
    }
    float spread = phase*phase;
    float radius = .035 + (.035 + .96*t*t + .19*t) * phase *
      mix(.85, 1.38*length(vec2(aspect,1.)), spread);
    radius += pow(phase,4.) * (1.3+aspect) * .48;
    float theta = a*.91 + arm*2.094 - 7.2*phase + .14*sin(2.*a+arm);
    return vec3(radius * vec2(cos(theta),sin(theta)), .24*sin(2.*theta));
  }

  void main() {
    coord = uv * 2. - 1.;
    float arm = seed.x;
    float t = uv.x;
    #ifdef DROPS
      t = seed.y;
    #endif
    float wave = 6.283185*t + arm*1.43;
    vec3 path = flow(t,arm);
    vec2 tangent = normalize(flow(t+.0008,arm).xy - flow(t-.0008,arm).xy);
    vec2 side = vec2(-tangent.y,tangent.x);
    strength = 1.;
    float radius = .093 + .044*sin(3.*wave-1.) + .025*sin(7.*wave+phase*3.);
    radius += .014*sin(13.*wave) + .008*sin(19.*wave);
    if (burst < .5) {
      radius *= (arm < .5 ? 1. : arm < 1.5 ? .28 : .075);
      radius *= mix(1.,.68,portrait);
      strength = 1.-smoothstep(.12,1.,phase);
    } else {
      radius = (radius + .044) * (1.12+aspect*.28) * smoothstep(0.,.43,phase)
        * (.34+.84*t) * (1.-smoothstep(.87,1.,t)) * (arm < 1.5 ? 1. : .56);
      strength = smoothstep(.0,.14,phase) * (1.-smoothstep(.79,1.,phase));
    }
    #ifdef DROPS
      float size = .003 + .032*pow(abs(seed.z),7.);
      float scatter = seed.w * (.07 + abs(seed.w)*.29);
      if (burst > .5) {
        scatter *= phase*1.38;
        size *= smoothstep(.0,.29,phase) * (1. + .95*phase);
        path.xy += .37*phase*phase*normalize(path.xy);
      } else {
        path.y -= phase*phase*.34;
        scatter *= mix(1.,.65,portrait);
      }
      path.xy += side * (scatter + sign(seed.w)*radius);
      path.z += .34*seed.z;
      path.xy += size*(coord.y*side + coord.x*tangent*(1.+.38*abs(seed.w)));
      normalView = vec3(tangent,0.);
    #else
      // Half of a twisted tube faces the eye. Disturb both edges at
      // different frequencies to break the silhouette into smaller waves.
      float v = coord.y;
      float b = wave*9. + v*3. - 5.*phase;
      float fine = sin(b*2.1)*.009 + .013*cos(3.*b + sin(wave*7.));
      float roll = v*1.57;
      float edge = sin(roll);
      float twist = sin(4.*wave-3.*phase);
      path.xy += side * radius * (edge + fine + .13*sin(b)*edge*edge);
      path.z += radius * (.44*cos(roll) + .22*twist*edge);
      float tilt = roll + .44*twist + .18*sin(b) + .08*sin(2.*b+v*4.);
      normalView = normalize(vec3(side*sin(tilt) + tangent*(.19*cos(b)+fine),cos(tilt)));
    #endif
    point = path;
    gl_Position = vec4(path.x/aspect,path.y,-path.z,1.);
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 normalView, point;
  varying vec2 coord;
  varying float strength;
  uniform float phase, burst, portrait;
  float strip(float d, float r) {
    return 1. - smoothstep(.0, r, abs(d));
  }

  void main() {
    float strengthLocal = strength;
    vec3 N = normalize(normalView);
    #ifdef DROPS
      float d = dot(coord,coord);
      if (d > 1.) discard;
      vec2 dir = normalView.xy;
      N = vec3(dir*coord.x+vec2(-dir.y,dir.x)*coord.y,sqrt(1.-d));
    #else
      float b = point.x*24.+point.y*15.+point.z*14. + phase*5.;
      N.xy += .035*vec2(sin(b*1.9+sin(b)+coord.y*9.),cos(2.8*b+coord.y*4.));
      N = normalize(N);
    #endif
    // Refracted horizon, cool skylight and narrow studio reflections.
    vec3 V = normalize(vec3(-.14*point.xy,1.));
    vec3 R = reflect(-V,N);
    vec3 T = refract(-V,N,.75);
    float incidence = abs(dot(N,V));
    float rim = pow(1.-incidence,2.);
    float horizon = T.y*2.2 + T.x*.62 + .18*sin(3.*R.x+R.y);
    vec3 deep = vec3(.016,.18,.54);
    vec3 sky = vec3(.32,.73,1.);
    vec3 tint = mix(deep,sky,smoothstep(-.45,.05,horizon));
    tint = mix(tint,vec3(.925,.99,1.),smoothstep(-.07,.49,horizon));
    tint *= .88+.12*cos(13.*horizon + 3.*R.x);
    tint = mix(tint,vec3(.03,.26,.62),strip(horizon-.32,.09)*.47);
    tint = mix(tint,deep,rim*.8);
    float box = strip(R.y-.57+.28*R.x,.19) + strip(R.x+.58,.09);
    float shine = strip(R.y+.58-.17*R.x,.055)+strip(horizon+.21,.037)
      + strip(R.x-.76,.046)+strip(incidence-.095,.07);
    tint += vec3(.9,.98,1.)*(.84*box+shine*.96);
    float alpha = .33 + .39*rim + .26*abs(horizon) + .32*(box+shine) + .19*burst;
    #ifdef DROPS
      alpha = .51+.44*rim;
      tint += .5*strip(distance(coord,vec2(-.32,.49)),.26);
    #endif
    if (burst < .5) {
      float edge = mix(.65,.55,portrait);
      strengthLocal *= 1.-smoothstep(edge,edge+.13,abs(point.y));
    }
    gl_FragColor = vec4(tint, clamp(alpha,0.,1.)*strengthLocal);
  }
`;

export function createWater() {
  const camera = new THREE.Camera();
  const scene = new THREE.Scene();
  const uniforms = {
    aspect: { value: 1 }, portrait: { value: 0 },
    phase: { value: 0 }, burst: { value: 0 },
  };
  function sheet(drops) {
    const base = new THREE.PlaneGeometry(1, 1, drops ? 1 : 336, drops ? 1 : 24);
    const geometry = new THREE.InstancedBufferGeometry();
    geometry.setIndex(base.index);
    geometry.setAttribute("position", base.attributes.position);
    geometry.setAttribute("uv", base.attributes.uv);
    const count = drops ? 210 : 3;
    const seeds = new Float32Array(count * 4);
    let state = 117;
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < count; i++)
      seeds.set([i % 3, random(), random() * 2 - 1, random() * 2 - 1], 4*i);
    geometry.setAttribute("seed", new THREE.InstancedBufferAttribute(seeds, 4));
    geometry.instanceCount = count;
    const material = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, uniforms,
      defines: drops ? { DROPS: 1 } : {},
      transparent: true, side: THREE.DoubleSide, forceSinglePass: true,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return () => {
      material.dispose();
      geometry.dispose();
    };
  }
  // Erase the macro pass progressively behind the spray without reading
  // pixels back from the GPU or allocating another canvas.
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: { amount: { value: 0 } },
    vertexShader: "void main(){gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: "uniform float amount; void main(){gl_FragColor=vec4(0.,0.,0.,amount);}",
    depthTest: false, depthWrite: false, transparent: true,
    blending: THREE.CustomBlending,
    blendSrc: THREE.ZeroFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }));
  veil.frustumCulled = false;
  const sheets = sheet(false);
  const spray = sheet(true);
  return {
    dissolve(renderer, amount) {
      veil.material.uniforms.amount.value = amount;
      renderer.render(veil, camera);
    },
    render(renderer, p, aspect, portrait, burst) {
      uniforms.aspect.value = aspect;
      uniforms.portrait.value = Number(portrait);
      uniforms.burst.value = Number(burst);
      uniforms.phase.value = burst ? Math.min(1, (p - .54) / .44) : p / .31;
      renderer.render(scene, camera);
    },
    dispose() {
      veil.geometry.dispose();
      veil.material.dispose();
      sheets();
      spray();
    },
  };
}
