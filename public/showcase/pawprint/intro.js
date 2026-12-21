import * as THREE from "./media/three.module.min.js";
import {createWater} from "./water.js";
import {packageModel,studio} from "./packages.js";
const { lerp, smoothstep } = THREE.MathUtils;

export function createScene(canvas, product, fail) {
  const gl = canvas.getContext("webgl2", {
    alpha: true, antialias: true, powerPreference: "low-power",
  });
  if (!gl) throw new Error("WebGL 2 unavailable");
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, alpha: true, antialias: true });
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  renderer.debug.onShaderError = () => queueMicrotask(fail);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(18, 1, 0.1, 50);
  const {object,cap}=packageModel(product);
  studio(scene);
  scene.add(object);
  const water = createWater();
  const focus = new THREE.Vector3();
  // WebKit can stop compositing a WebGL layer when its backing store
  // changes size after the first draw. Keep one bounded buffer on that
  // engine. The canvas still fits its container and the lens follows it.
  const fixedBuffer = navigator.vendor === "Apple Computer, Inc.";
  let initialized = false;
  let portrait = false;
  let resting = false;

  let fullHeight = 1;
  let frameWidth = 1;
  function resize(h = fullHeight) {
    const w = canvas.clientWidth;
    if (!w || !h) return;
    portrait = matchMedia("(max-aspect-ratio: 1/1)").matches;
    if (!initialized || !fixedBuffer) {
      const maxPixels = fixedBuffer ? 1650000 : 2150000;
      const pixelRatio = Math.min(devicePixelRatio, 2, Math.sqrt(maxPixels / (w * h)));
      const width = Math.round(w * pixelRatio);
      const height = Math.round(h * pixelRatio);
      if (canvas.width !== width || canvas.height !== height) renderer.setSize(width, height, false);
      initialized = true;
    }
    resting = false;
    frameWidth = w;
    fullHeight = h;
  }

  function draw(progress, arrival, visibleHeight) {
    if (resting) resize();
    const p = progress;
    const orbit = smoothstep(p, 0, .42);
    const overhead = smoothstep(p, .1, .6);
    const lift = smoothstep(p, .38, .54);
    const slide = smoothstep(p, .448, .625);
    const dive = smoothstep(p, .53, .83);
    const arc = Math.sin(Math.PI * orbit);
    // Adjust the lens without reallocating a WebGL buffer every scroll tick.
    const aspect = frameWidth / visibleHeight;
    camera.aspect = aspect;

    // Move the optical axis continuously from the label to the neck. Keep
    // the pivot at the focal plane so perspective stays consistent on phones.
    const initial = portrait ? Math.max(6.9, 4.10 / aspect) : Math.max(5.18, 10.92 / aspect);
    const close = Math.max(4.04, 3.15 / aspect);
    const height = lerp(initial, close, orbit) *
      (1 - .23 * smoothstep(p, .39, .6)) * (1 - .85 * dive);
    camera.position.z = lerp(17, 6.4, orbit) - dive * 3.8;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(.5 * height / camera.position.z));
    camera.updateProjectionMatrix();

    object.rotation.set(
      .115 + .06 * arrival + (Math.PI / 2 - .115) * overhead,
      -.055 - .22 * arrival + .65 * arc + .055 * orbit,
      (-.225 - .045 * arrival) * (1 - orbit) + .165 * arc, "ZXY",
    );
    focus.set(0, lerp(0, 1.26, orbit) - .39 * lift, 0).applyQuaternion(object.quaternion);
    object.position.set(
      height * arc * Math.min(aspect * .15, .29),
      height * ((portrait ? .015 : .046) * (1 - orbit) - .07 * lift * (1 - slide)), 0,
    ).sub(focus);
    cap.position.set(-slide * Math.max(3.8, aspect * 2.45), 1.13 + .86 * lift, -.98 * slide);
    cap.rotation.set(-.47 * slide, -1.02 * lift, .72 * slide);
    cap.visible = slide < 1;

    renderer.clear();
    if (p < .31) water.render(renderer, p + arrival * .023, aspect, portrait, false);
    if (p < .83) {
      renderer.clearDepth();
      renderer.render(scene, camera);
      if (p > .69) water.dissolve(renderer, smoothstep(p, .69, .83));
    }
    if (p > .54) {
      renderer.clearDepth();
      water.render(renderer, p, aspect, portrait, true);
    }
  }

  return {
    resize, draw,
    rest() {
      // Release the multisampled drawing buffer while browsing the store.
      if (!resting && !fixedBuffer) renderer.setSize(1, 1, false);
      resting = true;
    },
    dispose() {
      water.dispose();
      
      renderer.dispose();
    },
  };
}

export function introduction(product){
 const root=document.querySelector('.track'),surface=root.querySelector('canvas'),hero=document.querySelector('#store-home');
 let clean=()=>{};
 const mq=matchMedia('(prefers-reduced-motion:reduce)');
 const startScene=()=>{
   const abort = new AbortController(),{signal}=abort;
   let scene,frame=0;
   const bypass=()=>{const top=hero.getBoundingClientRect().top;abort.abort();cancelAnimationFrame(frame);scene?.dispose();root.hidden=true;if(top<innerHeight)window.scrollBy(0,hero.getBoundingClientRect().top-top)};
   clean=bypass;
   if(mq.matches||navigator.connection?.saveData||document.body.classList.contains("paused")){bypass();return}
   root.hidden=false;
   const header = document.querySelector("header");
    
    let start = 0;
    let distance = 1;
    let frameHeight = 1;
    let covered = -1;
    let last = -1;
    let previousTime = 0;
    let arrivalStart = 0;
    function draw(time) {
      frame = 0;
      if (signal.aborted || document.hidden) return;
      const target = Math.min(1, Math.max(0, (scrollY - start) / distance));
      // Smooth discrete wheel steps. Never take over the native scroll or
      // delay a jump past the sequence (skip, keyboard, fragment or history).
      const elapsed = Math.min(42, Math.max(1, time - previousTime));
      previousTime = time;
      const gap = target - last;
      const progress = last < 0 || target >= .98 || Math.abs(gap) < .0006
        ? target
        : target - gap * Math.exp(-elapsed / 58);
      const entrance = arrivalStart ? Math.max(0, 1 - (time - arrivalStart) / 1450) : 0;
      // The announcement and optional analytics notice scroll away before
      // the stage pins. Fit the opening to the space actually visible.
      const inset = Math.min(frameHeight - 1, Math.max(0, start - scrollY));
      if (progress === last && !entrance && inset === covered) return;
      if (inset !== covered) {
        covered = inset;
        root.style.setProperty("--covered", inset + "px");
      }
      last = progress;
      root.style.setProperty("--step", String(progress));
      root.toggleAttribute("data-finished", progress >= .98);
      if (progress !== target) schedule();
      if (progress >= .98) {
        scene?.rest();
        return;
      }
      if (!scene) return;
      try {
        scene.draw(progress, entrance ** 3 * Math.max(0, 1 - progress * 6), frameHeight - inset);
        if (!root.dataset.ready) root.dataset.ready = "true";
        if (entrance && progress < .17) schedule();
      } catch {
        bypass();
      }
    }
    function schedule() {
      if (!frame && !signal.aborted) frame = requestAnimationFrame(draw);
    }
    function measure() {
      const offset = header?.offsetHeight ?? 0;
      root.style.setProperty("--nav", offset + "px");
      start = root.getBoundingClientRect().top + scrollY - offset;
      // The track overlaps the store by one full, unobstructed frame.
      frameHeight = Math.max(1, -parseFloat(getComputedStyle(root).marginBottom));
      distance = Math.max(1, root.offsetHeight - frameHeight);
      scene?.resize(frameHeight);
      last = -1;
      schedule();
    }

    const observer = new ResizeObserver(measure);
    signal.addEventListener("abort", () => observer.disconnect());
    observer.observe(root);
    observer.observe(document.body);
    if (header) observer.observe(header);
    // A keyboard or assistive technology user may tab directly into
    // the main controls while the sticky layer is still in front of them.
    hero?.addEventListener("focusin", (event) => {
      if (event.target instanceof Element && event.target.matches(":focus-visible") && scrollY < start + .98 * distance) {
        hero.scrollIntoView({ behavior: "instant" });
      }
    }, { signal });
    window.addEventListener("scroll", schedule, { signal, passive: true });
    window.addEventListener("resize", measure, { signal });
    document.addEventListener("visibilitychange", schedule, { signal });
    mq.addEventListener("change", bypass, { signal });
    surface.addEventListener("webglcontextlost", bypass, { signal });
    measure();


   try{
     scene=createScene(surface,product,bypass);
     arrivalStart=performance.now();measure();
   }catch(e){console.warn(e.message);bypass()}
 };
 root.querySelector('button').onclick=()=>{hero.scrollIntoView({behavior:'instant'});hero.focus({preventScroll:true})};
 startScene();
 return {start:startScene, stop:()=>clean()}
}
