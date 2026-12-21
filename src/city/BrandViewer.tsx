import { useEffect, useRef, useState } from "react";
import { Minus, Plus, RotateCcw, RotateCw, Scan, X } from "lucide-react";
import * as T from "three";
import { activityFrames } from "./activityGraphics";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { branding, buildProduct, vialReverse, type BrandId } from "./brand";
import { release, shadowTexture } from "./shapes";
import "./brand.css";

type View = "Front" | "Back" | "Lid";
type Move = View | "left" | "right" | "up" | "down" | "in" | "out" | "reset";
const keys = new Map<string, Move>([
  ["Home", "reset"],
  ["End", "Back"],
  ["ArrowLeft", "left"],
  ["ArrowRight", "right"],
  ["ArrowUp", "up"],
  ["ArrowDown", "down"],
  ["+", "in"],
  ["=", "in"],
  ["-", "out"],
  ["0", "reset"],
  ["1", "Front"],
  ["2", "Back"],
  ["3", "Lid"],
]);

function studio(
  canvas: HTMLCanvasElement,
  id: BrandId,
  loaded: () => void,
  fallback: () => void,
  update: (view: View | null, zoom: number) => void,
) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 12);
  const jar = id === "ventures";
  const { root, height, ready } = buildProduct(id);
  root.scale.setScalar(1 / height);
  scene.add(root);
  const environment = new RoomEnvironment();
  const pmrem = new T.PMREMGenerator(renderer);
  const light = pmrem.fromScene(environment, 0.04);
  environment.dispose();
  pmrem.dispose();
  scene.environment = light.texture;
  scene.environmentIntensity = 0.57;
  const fill = new T.HemisphereLight(0xfffaff, 0xffefde, 0.9);
  const key = new T.DirectionalLight(0xfffaf3, 0.68);
  key.position.set(-3, 4, 5);
  scene.add(fill, key);
  const floor = new T.Mesh(
    new T.PlaneGeometry(jar ? 1.45 : 1.12, 1.1),
    new T.MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.7,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.502;
  scene.add(floor);

  const angles: Record<View, [number, number]> = {
    Front: [0, 0.11],
    Back: [jar ? Math.PI : -vialReverse, 0.025],
    Lid: [0, Math.PI / 2 - 0.002],
  };
  camera.position.set(0, 4 * Math.sin(0.11), 4 * Math.cos(0.11));
  const orbit = new OrbitControls(camera, canvas);
  orbit.enablePan = false;
  orbit.enableDamping = false;
  orbit.rotateSpeed = 0.73;
  orbit.minZoom = 0.8;
  orbit.maxZoom = 2.4;
  orbit.minPolarAngle = 0.001;
  orbit.maxPolarAngle = Math.PI - 0.001;
  let active = true,
    shown = false,
    animation: ((seconds: number) => void) | undefined;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function render() {
    if (!active || !shown) return;
    const yaw = orbit.getAzimuthalAngle(),
      pitch = Math.PI / 2 - orbit.getPolarAngle();
    const view = (Object.keys(angles) as View[]).find((label) => {
      const [a, b] = angles[label];
      return Math.cos(a - yaw) > 0.999 && Math.abs(pitch - b) < 0.016;
    });
    floor.visible = pitch > 0;
    floor.material.opacity = 0.68 * Math.min(1, Math.cos(pitch) * 2);
    renderer.render(scene, camera);
    update(view ?? null, Math.round(camera.zoom * 100));
  }
  function invalidate() {
    if (shown && !animation) frames.invalidate();
  }
  function resize(w: number, h: number, dpr: number) {
    const aspect = w / h;
    const half = Math.max(0.6, (jar ? 0.5 : 0.425) / aspect);
    camera.top = half;
    camera.bottom = -half;
    camera.left = -half * aspect;
    camera.right = half * aspect;
    camera.updateProjectionMatrix();
    renderer.setDrawingBufferSize(w, h, dpr);
  }
  const frames = activityFrames(canvas, {
    resize,
    redraw: render,
    tick(_now, seconds) {
      animation?.(seconds);
      render();
    },
  });
  function cancel() {
    animation = undefined;
    frames.setMode("still");
  }
  function move(cmd: Move) {
    cancel();
    const a = orbit.getAzimuthalAngle(),
      b = Math.PI / 2 - orbit.getPolarAngle(),
      z = camera.zoom;
    let yaw = a,
      pitch = b,
      zoom = z;
    if (cmd === "left" || cmd === "right") yaw += cmd === "left" ? 0.48 : -0.48;
    else if (cmd === "up" || cmd === "down")
      pitch = T.MathUtils.clamp(b + (cmd === "up" ? 0.25 : -0.25), -1.56, 1.56);
    else if (cmd === "in" || cmd === "out")
      zoom = T.MathUtils.clamp(z * (cmd === "in" ? 1.2 : 1 / 1.2), orbit.minZoom, orbit.maxZoom);
    else {
      [yaw, pitch] = angles[cmd === "reset" ? "Front" : cmd];
      zoom = cmd === "Lid" ? (jar ? 1.18 : 1.63) : 1;
    }
    const delta = Math.atan2(Math.sin(yaw - a), Math.cos(yaw - a));
    let elapsed = 0;
    animation = (seconds) => {
      elapsed += seconds;
      const progress = reduced.matches ? 1 : Math.min(1, elapsed / 0.34);
      const t = 1 - (1 - progress) ** 3;
      camera.position.setFromSphericalCoords(
        4,
        Math.PI / 2 - T.MathUtils.lerp(b, pitch, t),
        a + t * delta,
      );
      camera.zoom = T.MathUtils.lerp(z, zoom, t);
      camera.updateProjectionMatrix();
      orbit.update();
      if (progress === 1) cancel();
    };
    frames.setMode("active");
  }
  orbit.addEventListener("change", invalidate);
  orbit.addEventListener("start", cancel);
  canvas.addEventListener("webglcontextlost", fallback);
  void ready
    .then(() => {
      if (!active) return;
      shown = true;
      frames.invalidate();
      loaded();
    })
    .catch(() => {
      if (active) fallback();
    });
  return {
    move,
    dispose() {
      active = false;
      frames.dispose();
      canvas.removeEventListener("webglcontextlost", fallback);
      orbit.removeEventListener("change", invalidate);
      orbit.removeEventListener("start", cancel);
      orbit.dispose();
      release(scene);
      light.dispose();
      renderer.dispose();
    },
  };
}

type Props = { id: BrandId; onExit: () => void };
export default function BrandViewer(props: Props) {
  return <Inspection key={props.id} {...props} />;
}

function Inspection({ id, onExit }: Props) {
  const data = branding[id];
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const control = useRef<ReturnType<typeof studio> | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "photo">("loading");
  const [view, setView] = useState<View | null>("Front");
  const [zoom, setZoom] = useState(100);
  useEffect(() => {
    const host = dialog.current!;
    host.showModal();
    canvas.current?.focus({ preventScroll: true });
    return () => host.close();
  }, []);
  const photo = status === "photo";
  useEffect(() => {
    if (photo) return;
    const fail = () => setStatus("photo");
    try {
      control.current = studio(
        canvas.current!,
        id,
        () => setStatus("ready"),
        fail,
        (label, z) => {
          setView(label);
          setZoom(z);
        },
      );
    } catch {
      fail();
    }
    return () => {
      control.current?.dispose();
      control.current = null;
    };
  }, [id, photo]);
  function button(cmd: Move, title: string, Icon: typeof X, disabled = false) {
    return (
      <button
        type="button"
        title={title}
        aria-label={title}
        disabled={disabled}
        onClick={() => control.current?.move(cmd)}
      >
        <Icon size={20} />
      </button>
    );
  }
  return (
    <dialog
      className={"brand-view brand-" + id}
      ref={dialog}
      aria-label={data.title + " product inspection"}
      onCancel={(e) => {
        e.preventDefault();
        onExit();
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.metaKey || e.altKey || e.ctrlKey) return;
        const cmd = keys.get(e.key);
        if (cmd) {
          e.preventDefault();
          control.current?.move(cmd);
        }
      }}
    >
      <div className="brand-top">
        <img src={data.logo} alt="" />
        <div>
          <h2>{data.title}</h2>
          <span>{data.subtitle}</span>
        </div>
        <button
          type="button"
          aria-label="Close inspection"
          title="Close inspection"
          onClick={onExit}
        >
          <X size={22} />
        </button>
      </div>
      <div className="brand-stage">
        {status !== "ready" && <img src={data.photo} alt={data.title + " product photograph"} />}
        <canvas
          ref={canvas}
          tabIndex={0}
          aria-label={
            "3D " +
            data.title +
            ". Drag or use arrow keys to rotate. Pinch or use plus and minus to zoom. Home resets the view."
          }
          hidden={status === "photo"}
        />
      </div>
      {status === "ready" ? (
        <div className="brand-tools">
          <div role="group" aria-label="Product view" className="brand-angles">
            {(["Front", "Back", "Lid"] as const).map((label) => (
              <button
                type="button"
                key={label}
                aria-pressed={view === label}
                onClick={() => control.current?.move(label)}
              >
                {label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Rotation and magnification" className="brand-dial">
            {button("left", "Turn left", RotateCcw)}
            {button("right", "Turn right", RotateCw)}
            {button("reset", "Reset view", Scan)}
            {button("out", "Zoom out", Minus, zoom <= 80)}
            <output>{zoom}%</output>
            {button("in", "Zoom in", Plus, zoom >= 240)}
          </div>
        </div>
      ) : (
        <div role="status" className="brand-status">
          {status === "loading" ? "Loading 3D view..." : "Product photograph"}
        </div>
      )}
    </dialog>
  );
}
