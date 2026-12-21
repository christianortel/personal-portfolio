import { useEffect, useRef, useState } from "react";
import * as T from "three";
import { activityFrames } from "./activityGraphics";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  BicepsFlexed,
  Check,
  ChevronsUp,
  Footprints,
  Hand,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  X,
} from "lucide-react";
import { Builder, release, tau, v } from "./shapes";
import { createRig, physique } from "./rig";
import { portrait } from "./character";
import { lifts, type Journey } from "./progress";
import { launchComparison, sprintTank } from "./trainingImpact";
import {
  advance,
  clamp,
  duration,
  input,
  meter,
  newSet,
  setProgress,
  stations,
  type Action,
  type Exercise,
  type WorkoutState,
} from "./workoutLogic";
import "./workout.css";

export type { Exercise } from "./workoutLogic";
const ink = 0x18314a,
  dark = 0x0e2036,
  steel = 0x8299aa,
  chrome = 0xd4e6ee,
  white = 0xfffbef,
  orange = 0xff6138,
  yellow = 0xffc838,
  mint = 0x12bb9d,
  teal = 0x087e82,
  red = 0xe6363a;
const skin = 0xffb98f;
const sides = [-1, 1];
const { sin, cos, PI } = Math;
const up = v(0, 1, 0),
  down = v(0, -1, 0);

function model(make: (b: Builder) => void) {
  const group = new T.Scene();
  const b = new Builder(group, 32);
  make(b);
  b.finish();
  return group;
}

// Both ends of each chain are prescribed by the pose and equipment. Project a
// bend direction onto the plane normal to that span to find the elbow or knee.
function chain(a: T.Bone, b: T.Bone, length: number) {
  const axis = v(0, 0, 0),
    mid = v(0, 0, 0),
    dir = v(0, 0, 0);
  function segment(bone: T.Bone, start: T.Vector3, end: T.Vector3) {
    bone.position.copy(start);
    dir.subVectors(end, start);
    bone.scale.y = dir.length() / length;
    bone.quaternion.setFromUnitVectors(down, dir.normalize());
  }
  return (from: T.Vector3, to: T.Vector3, bend: T.Vector3) => {
    const half = axis.subVectors(to, from).length() * 0.5;
    axis.normalize();
    mid
      .copy(bend)
      .addScaledVector(axis, -axis.dot(bend))
      .normalize()
      .multiplyScalar(Math.sqrt(Math.max(0, length * length - half * half)))
      .add(from)
      .addScaledVector(axis, half);
    segment(a, from, mid);
    segment(b, mid, to);
  };
}

function athlete(boxing: boolean) {
  const root = new T.Group();
  const { joint, bind } = createRig(root);
  const part = (name: string) => joint(root, name, 0, 0, 0);
  const body = part("jersey");
  body.form(ink, [
    [-0.115, 0.244, 0.165],
    [0.08, 0.258, 0.185],
    [0.14, 0.231, 0.15],
  ]);
  body.form(orange, [
    [0.07, 0.262, 0.184],
    [0.2, 0.237, 0.16],
    [0.47, 0.308, 0.192],
    [0.59, 0.312, 0.173],
    [0.68, 0.2, 0.136],
  ]);
  body.form(white, [
    [0.11, 0.26, 0.185],
    [0.139, 0.258, 0.18],
  ]);
  body.form(skin, [
    [0.61, 0.119, 0.11],
    [0.84, 0.122, 0.125],
  ]);
  body.form(ink, [
    [0.647, 0.175, 0.15],
    [0.691, 0.145, 0.128],
  ]);
  body.panel(white, 0.196, [
    [-0.125, 0.53],
    [0.12, 0.53],
    [0.125, 0.29],
    [-0.125, 0.29],
  ]);
  body.box(ink, [-0.05, 0.405, 0.201], [0.083, 0.155, 0.014]);
  body.box(white, [-0.05, 0.405, 0.21], [0.036, 0.106, 0.01]);
  body.box(ink, [0.046, 0.469, 0.201], [0.081, 0.028, 0.015]);
  body.box(ink, [0.055, 0.407, 0.201], [0.027, 0.138, 0.013], -0.29);
  const head = part("head");
  const express = portrait(head, joint);
  const limbs = sides.map((s) => {
    body.box(yellow, [s * 0.25, 0.54, 0.173], [0.028, 0.143, 0.024], -s * 0.12);
    const arm = part("arm" + s),
      fore = part("fore" + s),
      hand = part("hand" + s);
    arm.form(skin, [
      [-0.427, 0.061, 0.058],
      [-0.35, 0.086, 0.094],
      [-0.215, 0.109, 0.115],
      [0, 0.094, 0.108],
    ]);
    arm.form(orange, [
      [-0.166, 0.115, 0.129],
      [-0.02, 0.126, 0.138],
      [0.058, 0.103, 0.109],
      [0.09, 0.063, 0.07],
    ]);
    arm.form(ink, [
      [-0.179, 0.118, 0.131],
      [-0.144, 0.121, 0.132],
    ]);
    fore.form(skin, [
      [-0.367, 0.066, 0.072],
      [-0.16, 0.092, 0.095],
      [-0.043, 0.095, 0.098],
      [0.051, 0.066, 0.064],
    ]);
    fore.form(boxing ? ink : white, [
      [-0.335, 0.081, 0.085],
      [-0.246, 0.088, 0.09],
    ]);
    fore.form(boxing ? yellow : mint, [
      [-0.317, 0.085, 0.087],
      [-0.289, 0.088, 0.09],
    ]);
    hand.oval(boxing ? red : skin, [0, 0, 0], boxing ? [0.302, 0.328, 0.34] : [0.177, 0.173, 0.18]);
    hand.oval(
      boxing ? orange : 0xffa077,
      [-s * (boxing ? 0.109 : 0.06), 0.014, 0.041],
      boxing ? [0.156, 0.19, 0.147] : [0.097, 0.099, 0.1],
    );
    const thigh = part("thigh" + s),
      calf = part("calf" + s),
      shoe = part("shoe" + s);
    thigh.form(skin, [
      [-0.509, 0.071, 0.073],
      [-0.44, 0.1, 0.108],
      [-0.293, 0.116, 0.126],
      [-0.136, 0.138, 0.145],
    ]);
    thigh.form(ink, [
      [-0.302, 0.134, 0.148],
      [-0.128, 0.15, 0.168],
      [0.053, 0.139, 0.15],
    ]);
    thigh.form(mint, [
      [-0.317, 0.136, 0.149],
      [-0.277, 0.14, 0.154],
    ]);
    calf.form(skin, [
      [-0.452, 0.066, 0.076],
      [-0.199, 0.092, 0.107],
      [-0.112, 0.107, 0.116],
      [0.012, 0.098, 0.097],
      [0.067, 0.069, 0.07],
    ]);
    calf.form(white, [
      [-0.435, 0.083, 0.091],
      [-0.224, 0.097, 0.108],
    ]);
    calf.form(ink, [
      [-0.287, 0.097, 0.104],
      [-0.26, 0.097, 0.107],
    ]);
    shoe.form(white, [
      [-0.115, 0.114, 0.193, 0.055],
      [-0.071, 0.119, 0.209, 0.058],
      [-0.02, 0.114, 0.196, 0.05],
      [0.061, 0.094, 0.117, -0.015],
    ]);
    shoe.form(mint, [
      [-0.118, 0.114, 0.199, 0.058],
      [-0.089, 0.121, 0.21, 0.058],
    ]);
    shoe.oval(orange, [0, 0.004, -0.063], [0.202, 0.125, 0.126]);
    for (let i = 0; i < 3; i++)
      shoe.box(ink, [0, 0.044 - 0.013 * i, 0.066 + i * 0.041], [0.13, 0.016, 0.016]);
    return {
      s,
      hand: hand.bone,
      shoe: shoe.bone,
      bicep: arm.bone,
      forearm: fore.bone,
      quad: thigh.bone,
      calf: calf.bone,
      leg: chain(thigh.bone, calf.bone, 0.451),
      arm: chain(arm.bone, fore.bone, 0.398),
    };
  });
  bind();
  head.bone.scale.set(0.615, 0.64, 0.625);
  let build = physique(0);
  function train(strength: number) {
    build = physique(strength);
    body.bone.scale.set(build.chest, 1, build.depth);
    for (const { quad, calf, forearm } of limbs) {
      quad.scale.x = quad.scale.z = build.thigh;
      calf.scale.x = calf.scale.z = build.calf;
      forearm.scale.x = forearm.scale.z = build.forearm;
    }
  }
  const temp = v(0, 0, 0),
    bend = v(0, 0, 0);
  function pose(
    state: WorkoutState,
    clock: number,
    machine: ReturnType<typeof equipment>,
    reduced: boolean,
  ) {
    const { exercise: e, position: p, balance, rotation } = state;
    const cycle = rotation * tau;
    const rest = reduced ? 0 : 0.009 * sin(clock * 2.7);
    const load = e === "bike" ? clamp(state.rpm / 90) : p;
    let y = 0.996,
      z = 0,
      x = 0,
      lean = 0,
      twist = 0,
      roll = 0;
    const pulse = sin(PI * (1 - state.impact / 0.34));
    const stride = e === "run" ? clamp(p * 3) : 0;
    switch (e) {
      case "bench":
        y = 0.729;
        z = 0.305;
        lean = -PI / 2;
        break;
      case "squat":
        y -= 0.417 * p;
        z = -0.32 * p;
        lean = 0.11 + 0.49 * p;
        roll = -0.16 * balance;
        x = 0.115 * balance;
        break;
      case "deadlift":
        y = 0.615 + 0.38 * p;
        z = -0.31 + 0.27 * p;
        lean = 0.99 - 0.92 * T.MathUtils.smoothstep(p, 0.12, 1);
        break;
      case "pullups":
        y = 1.493 + 0.586 * p;
        z = -0.07 - 0.062 * p;
        lean = 0.09 - 0.12 * p;
        break;
      case "boxing":
        y = 0.925 + rest * 2;
        z = -0.333 + 0.08 * pulse;
        lean = 0.124 + 0.064 * pulse;
        twist = -state.punch * 0.31 * pulse;
        roll = -state.punch * 0.078 * pulse;
        break;
      case "bike":
        y = 1.068;
        z = -0.282;
        lean = 0.5;
        roll = sin(cycle) * 0.048;
        twist = 0.062 * cos(cycle) * load;
        break;
      case "run":
        y = 1.21 + stride * (0.07 * sin(cycle) ** 2 - 0.064);
        z = -0.13;
        lean = 0.05 + 0.2 * stride;
        twist = -0.16 * stride * cos(cycle);
        roll = 0.041 * stride * sin(cycle);
        break;
      case "rowing":
        y = 0.496;
        // Legs drive first, hips open, then the handle comes into the ribs.
        z = 0.055 - 0.542 * T.MathUtils.smoothstep(p, 0, 0.82);
        lean = 0.54 - 0.79 * T.MathUtils.smoothstep(p, 0.22, 0.94);
        break;
    }
    body.bone.position.set(x, y, z);
    body.bone.rotation.set(lean, twist, roll, "ZXY");
    const local = (point: T.Vector3, a: number, h: number, d: number) =>
      point.set(a, h, d).applyQuaternion(body.bone.quaternion).add(body.bone.position);
    local(head.bone.position, 0, 0.994 + rest, 0.01);
    head.bone.rotation.set(e === "bench" ? -1.41 : lean * 0.25 + rest, twist * 0.31, roll * 0.55);
    const effort = e === "boxing" ? pulse : load;
    express(
      clock,
      reduced,
      twist * 0.06,
      e === "pullups" ? 0.007 : -0.006 * effort,
      state.flash && state.points ? state.flash : -0.88 * effort,
    );
    machine.move(state, body.bone, cycle, pulse);
    for (const { s, hand, shoe, leg, arm, bicep } of limbs) {
      const foot = shoe.position,
        grip = hand.position;
      const phase = s < 0 ? cycle : cycle + PI;
      foot.set(0.22 * s, 0.119, 0);
      shoe.rotation.x = 0;
      bend.set(s * 0.36, -1, -0.57);
      switch (e) {
        case "bench":
          foot.set(s * 0.403, 0.119, 0.851);
          grip.copy(machine.bar.position);
          grip.x = 0.534 * s;
          bend.set(s, 0.05, 0.64);
          break;
        case "deadlift":
          grip.copy(machine.bar.position);
          grip.x = 0.407 * s;
          bend.set(s * 0.6, 0, -1);
          break;
        case "squat":
          foot.x = s * 0.345;
          local(grip, s * 0.628, 0.684, -0.191);
          bend.set(s * 0.35, -1, -0.35);
          break;
        case "pullups":
          grip.set(s * 0.573, 2.8, 0.297);
          foot.set(s * 0.145, y - 0.74 + 0.12 * p, -0.516 - 0.08 * p);
          shoe.rotation.x = 0.46 + 0.22 * p;
          bend.set(s, -0.63, 0.09);
          break;
        case "boxing": {
          const hit = state.punch === s ? pulse : 0;
          foot.z = -0.333 + s * 0.305;
          shoe.rotation.x = hit * 0.24;
          foot.y += hit * 0.059;
          grip.set(s * 0.285, 1.587 + 0.126 * (1 - hit) + rest, 0.108 + 0.442 * hit);
          break;
        }
        case "bike":
          shoe.rotation.x = 0.14 - 0.19 * cos(phase);
          foot
            .set(0, -0.118, 0.081)
            .applyQuaternion(shoe.quaternion)
            .negate()
            .add(machine.pedals[s < 0 ? 0 : 1].position);
          foot.x = s * 0.237;
          foot.y += 0.029;
          grip.set(s * 0.365, 1.412, 0.644);
          break;
        case "rowing":
          foot.set(s * 0.183, 0.252, 0.377);
          shoe.rotation.x = -0.91;
          grip.copy(machine.bar.position);
          grip.x = s * 0.343;
          bend.set(s * 0.83, -0.31, -1);
          break;
        case "run": {
          const air = Math.max(0, sin(phase)) * stride;
          foot.set(
            s * 0.16,
            0.336 + 0.285 * air + 0.049 * stride * cos(phase) ** 4,
            z - 0.386 * cos(phase) * stride,
          );
          shoe.rotation.x = 0.68 * air;
          grip.set(
            s * 0.397,
            y + 0.208 + 0.284 * stride * cos(phase),
            0.21 + 0.294 * stride * cos(phase),
          );
          break;
        }
      }
      local(temp, 0.31 * build.chest * s, 0.577, 0);
      const flex = clamp(1 - temp.distanceTo(grip) / 0.796);
      bicep.scale.x = bicep.scale.z = build.arm * (1 + 0.16 * flex);
      arm(temp, grip, bend);
      leg(temp.set(x + s * 0.148, y, z), foot, bend.set(0.096 * s, e === "bench" ? 0.86 : 0, 1));
    }
  }
  return { root, pose, train };
}

function disc(
  b: Builder,
  color: number,
  x: number,
  y: number,
  z: number,
  r: number,
  depth: number,
) {
  b.shape("post", color, x, y, z, r * 2, depth, r * 2, 0, 0, PI / 2);
}

function plates(b: Builder) {
  disc(b, chrome, 0, 0, 0, 0.038, 2.69);
  for (const s of sides) {
    disc(b, ink, 0.53 * s, 0, 0, 0.043, 0.44);
    disc(b, steel, s * 1.1, 0, 0, 0.065, 0.57);
    disc(b, dark, s * 0.85, 0, 0, 0.11, 0.084);
    for (let i = 0; i < 3; i++) {
      disc(b, [mint, yellow, red][i], s * (0.935 + i * 0.116), 0, 0, 0.358 - i * 0.017, 0.11);
    }
    disc(b, ink, s * 1.226, 0, 0, 0.263, 0.036);
    disc(b, red, s * 1.253, 0, 0, 0.171, 0.035);
    disc(b, white, s * 1.276, 0, 0, 0.092, 0.024);
    for (let j = 0; j < 6; j++) {
      const a = (j * tau) / 6;
      disc(b, chrome, s * 1.25, 0.213 * sin(a), 0.213 * cos(a), 0.013, 0.015);
    }
  }
}

function rack(b: Builder, e: Exercise) {
  const tall = e === "pullups",
    bench = e === "bench";
  const h = tall ? 2.82 : bench ? 1.53 : 1.95;
  const z = tall ? 0.297 : bench ? -0.634 : -0.58;
  for (const s of sides) {
    const x = s * (tall ? 0.99 : 0.747);
    b.box(ink, x, 0.067, z, 0.167, 0.119, 1.32);
    for (const q of sides) b.box(dark, x, 0.081, z + 0.6 * q, 0.21, 0.162, 0.184);
    b.box(orange, x, h / 2, z, 0.114, h, 0.112);
    b.box(ink, x, h, z, 0.133, 0.088, 0.145);
    b.beam(steel, v(x, 0.14, z - 0.5), v(x, 0.6, z), 0.04);
    for (let i = 0.3; i < h; i += 0.123) b.box(ink, x, i, z + 0.057, 0.034, 0.034, 0.012);
    if (!tall) {
      b.box(ink, x, h - 0.24, z + 0.09, 0.105, 0.055, 0.23);
      b.box(steel, x, h - 0.2, z + 0.192, 0.078, 0.09, 0.039);
    }
  }
  if (tall) {
    disc(b, chrome, 0, 2.8, z, 0.041, 2.12);
    for (const s of sides) disc(b, dark, s * 0.562, 2.8, z, 0.052, 0.494);
  }
  if (bench) {
    b.shape("round", ink, 0, 0.456, -0.26, 0.603, 0.142, 1.677);
    b.box(mint, 0, 0.377, -0.26, 0.573, 0.037, 1.62);
    for (const q of sides) {
      b.box(steel, 0, 0.226, -0.24 + q * 0.55, 0.135, 0.35, 0.135);
      b.box(dark, 0, 0.056, -0.24 + q * 0.55, 0.75, 0.092, 0.122);
    }
  }
}

function cardio(b: Builder, e: Exercise) {
  if (e === "run") {
    b.shape("round", ink, 0, 0.107, 0, 1.28, 0.198, 2.46);
    b.box(0x36465d, 0, 0.19, -0.04, 1.025, 0.041, 2.27);
    for (const s of sides) {
      b.box(mint, s * 0.585, 0.2, -0.04, 0.109, 0.036, 2.33);
      b.beam(ink, v(s * 0.544, 0.208, 0.99), v(s * 0.544, 1.46, 0.754), 0.063);
      b.beam(steel, v(s * 0.544, 1.225, 0.8), v(s * 0.544, 1.225, 0.254), 0.047);
      b.box(orange, s * 0.54, 1.225, 0.35, 0.107, 0.108, 0.32);
    }
    b.shape("round", ink, 0, 1.46, 0.757, 1.19, 0.448, 0.19, 0.36);
    b.shape("box", teal, 0, 1.492, 0.655, 0.658, 0.27, 0.029, 0.36);
    for (let i = 0; i < 7; i++)
      b.shape("box", yellow, (i - 3) * 0.072, 1.457, 0.619, 0.041, 0.038 + 0.021 * i, 0.014, 0.36);
    b.box(red, 0, 1.266, 0.595, 0.142, 0.054, 0.085);
    return;
  }
  const spin = e === "bike";
  for (const s of sides) {
    b.box(dark, 0, 0.07, s * 0.72, 0.791, 0.109, 0.132);
    b.box(orange, s * 0.365, 0.074, 0.72, 0.104, 0.139, 0.172);
    b.box(orange, s * 0.365, 0.074, -0.72, 0.104, 0.139, 0.172);
  }
  b.box(ink, 0, 0.159, 0, 0.155, 0.139, 1.6);
  if (spin) {
    b.beam(teal, v(0, 0.19, -0.697), v(0, 0.86, 0.48), 0.093);
    b.beam(teal, v(0, 0.19, 0.66), v(0, 0.966, -0.34), 0.103);
    b.beam(steel, v(0, 0.76, -0.077), v(0, 0.955, -0.314), 0.053);
    b.shape("round", dark, 0, 0.951, -0.28, 0.381, 0.122, 0.418);
    b.beam(ink, v(0, 0.32, 0.535), v(0, 1.403, 0.644), 0.064);
    disc(b, ink, 0, 1.412, 0.644, 0.052, 0.89);
    b.shape("box", steel, 0, 1.465, 0.667, 0.247, 0.193, 0.093, 0.43);
    disc(b, dark, 0, 0.47, 0.17, 0.19, 0.236);
  } else {
    b.box(steel, 0, 0.247, -0.309, 0.156, 0.113, 1.76);
    b.box(ink, 0, 0.143, -1.1, 0.58, 0.249, 0.127);
    for (const s of sides) {
      b.shape("box", dark, s * 0.183, 0.263, 0.493, 0.229, 0.085, 0.405, -0.91);
      b.shape("box", mint, s * 0.183, 0.352, 0.388, 0.251, 0.061, 0.099, -0.91);
    }
    b.beam(ink, v(0, 0.265, 0.74), v(0, 1.12, 1.04), 0.061);
    b.shape("box", ink, 0, 1.118, 1.047, 0.341, 0.258, 0.121, 0.33);
    b.shape("box", teal, 0, 1.15, 0.973, 0.274, 0.196, 0.026, 0.33);
  }
}

function equipment(e: Exercise) {
  const root = model((b) => {
    if (e === "bench" || e === "squat" || e === "pullups") rack(b, e);
    if (e === "run" || e === "rowing" || e === "bike") cardio(b, e);
    if (e === "boxing") {
      b.post(ink, 0, 0.104, 0.942, 0.471, 0.206);
      b.post(orange, 0, 0.217, 0.942, 0.348, 0.072);
      b.post(steel, 0, 0.574, 0.942, 0.073, 0.72);
      b.shape("round", dark, 0, 1.427, 0.942, 0.573, 1.299, 0.492);
      for (const y of [1.04, 1.947]) b.shape("round", red, 0, y, 0.942, 0.589, 0.127, 0.5);
      for (const s of sides) b.beam(steel, v(0, 1.466, 0.942), v(0.284 * s, 1.59, 0.771), 0.06);
    }
  });
  const bar = model((b) => {
    if (e === "rowing") disc(b, ink, 0, 0, 0, 0.042, 0.91);
    if (e === "bench" || e === "squat" || e === "deadlift") plates(b);
  });
  root.add(bar);
  const seat = model((b) => {
    if (e === "rowing") b.shape("round", dark, 0, 0, 0, 0.515, 0.123, 0.34);
  });
  const wheel = model((b) => {
    if (e !== "bike" && e !== "rowing") return;
    disc(b, ink, 0, 0, 0, 0.373, 0.185);
    disc(b, orange, 0, 0, 0, 0.314, 0.193);
    disc(b, dark, 0, 0, 0, 0.252, 0.202);
    disc(b, chrome, 0, 0, 0, 0.065, 0.241);
    for (const s of sides)
      for (let i = 0; i < 8; i++) {
        const angle = (tau * i) / 8;
        b.shape(
          "box",
          steel,
          s * 0.105,
          0.144 * cos(angle),
          0.144 * sin(angle),
          0.016,
          0.141,
          0.024,
          angle,
        );
      }
  });
  wheel.position.set(0, 0.51, e === "bike" ? 0.612 : 0.948);
  root.add(wheel, seat);
  const cord = new T.Mesh(
    new T.CylinderGeometry(0.014, 0.014, 1, 7),
    new T.MeshLambertMaterial({ color: ink }),
  );
  cord.visible = e === "rowing";
  root.add(cord);
  const drum = v(0, 0.68, 0.915),
    line = v(0, 0, 0);
  const pedals =
    e === "bike"
      ? sides.map((s) =>
          model((b) => {
            b.box(dark, s * 0.237, 0, 0, 0.206, 0.059, 0.189);
            b.box(yellow, s * 0.237, 0, 0.091, 0.167, 0.047, 0.021);
          }),
        )
      : [];
  const crank = model((b) => {
    if (e === "bike")
      for (const s of sides) {
        b.beam(chrome, v(s * 0.146, 0, 0), v(s * 0.146, -0.217 * s, 0), 0.024);
        disc(b, ink, s * 0.188, -0.217 * s, 0, 0.026, 0.129);
      }
  });
  crank.position.set(0, 0.47, 0.17);
  root.add(crank, ...pedals);
  const belt =
    e === "run"
      ? Array.from({ length: 9 }, () =>
          model((b) => b.box(steel, 0, 0.212, 0, 0.918, 0.003, 0.019)),
        )
      : [];
  if (belt.length) root.add(...belt);
  const pads =
    e === "boxing"
      ? sides.map(() =>
          model((b) => {
            b.shape("post", red, 0, 0, 0, 0.367, 0.147, 0.367, PI / 2);
            b.shape("post", white, 0, 0, -0.078, 0.244, 0.023, 0.244, PI / 2);
            b.shape("post", ink, 0, 0, -0.093, 0.152, 0.018, 0.152, PI / 2);
          }),
        )
      : [];
  if (pads.length) root.add(...pads);
  function move(state: WorkoutState, body: T.Bone, cycle: number, pulse: number) {
    const p = state.position;
    switch (e) {
      case "bench":
        bar.position.set(0, 1.471 - 0.555 * p, -0.29 + 0.08 * p);
        break;
      case "deadlift":
        bar.position.set(0, 0.359 + 0.537 * p, 0.325 - 0.076 * p);
        break;
      case "squat":
        bar.position.set(0, 0.684, -0.191).applyQuaternion(body.quaternion).add(body.position);
        bar.quaternion.copy(body.quaternion);
        break;
      case "bike":
        wheel.rotation.x = cycle * 2;
        crank.rotation.x = cycle;
        pedals.forEach((pedal, i) =>
          pedal.position.set(
            0,
            0.47 - sides[i] * 0.217 * cos(cycle),
            0.17 - sides[i] * 0.217 * sin(cycle),
          ),
        );
        break;
      case "rowing":
        seat.position.set(0, 0.364, body.position.z);
        bar.position.set(0, 0.797 + 0.16 * p, 0.914 - 1.17 * p);
        cord.position.copy(drum).lerp(bar.position, 0.5);
        cord.scale.y = line.subVectors(drum, bar.position).length();
        cord.quaternion.setFromUnitVectors(up, line.normalize());
        wheel.rotation.x = p * 5;
        break;
      case "run":
        belt.forEach(
          (mark, i) => (mark.position.z = 1.05 - ((i * 0.25 + state.rotation * 1.68) % 2.25)),
        );
        break;
      case "boxing":
        pads.forEach((pad, i) => {
          const active = meter(state).active === (i ? "right" : "left");
          pad.position.set(
            0.284 * sides[i],
            1.587,
            0.77 + (state.punch === sides[i] ? 0.073 * pulse : 0),
          );
          pad.scale.setScalar(active ? 1.22 : 1);
        });
        break;
    }
  }
  return { root, bar, move, pedals };
}

// A sunlit training deck overlooking the waterfront.
function gym(b: Builder) {
  b.box(0xe8b376, 0, -0.084, 0, 19, 0.16, 16);
  for (let i = -18; i <= 18; i++) {
    const x = i * 0.47;
    b.box([0xecbd87, 0xe5b57c, 0xf2c994, 0xf6ce98][(i + 19) % 4], x, -0.012, 0, 0.465, 0.024, 14);
    for (let j = -2; j <= 2; j++)
      b.box(0xc18b63, x, 0.001, j * 2.8 + (i % 3) * 0.81, 0.47, 0.002, 0.007);
  }
  b.shape("round", 0x236271, 0, 0.016, 0, 4.21, 0.046, 3.2);
  b.box(0x294556, 0, 0.042, 0, 4.083, 0.008, 3.064);
  for (const s of sides) {
    b.box(0x79c7bb, s * 1.921, 0.047, 0, 0.021, 0.002, 2.867);
    b.box(0x79c7bb, 0, 0.047, 1.431 * s, 3.85, 0.002, 0.019);
    for (let i = -5; i < 6; i++)
      b.box(0x77909b, s * 1.81, 0.047, i * 0.229, i % 3 ? 0.1 : 0.156, 0.002, 0.016);
  }
  b.box(0x99dff2, 0, 5, -25, 95, 31, 0.21);
  b.box(0x43bfcc, 0, -1.4, -8, 60, 0.5, 25);
  for (let i = 0; i < 33; i++) {
    const x = (i - 16) * 1.32,
      h = 1.1 + ((i * 7) % 11) * 0.356;
    b.box([0x61a7c4, 0x82b8ce, 0xaecbd3][i % 3], x, h / 2 - 1.3, -17 + (i % 3), 1.27, h, 1.39);
    b.box(0xfff6c2, x, h - 1.3, -17 + (i % 3), 1.24, 0.132, 1.412);
    for (let j = 0; j < h - 0.16; j += 0.4)
      b.box(0xcaf1f4, x, j - 1.4, -16.28 + (i % 3), 1.03, 0.129, 0.02);
    b.shape("ball", white, x, 3.65 + sin(i * 0.43) * 1.2, -19, 3.19, 0.73, 2.84);
  }
  b.box(0xf7e7cf, 0, 0.313, -4.12, 17, 0.63, 0.32);
  b.box(teal, 0, 0.606, -4.12, 17, 0.148, 0.47);
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.18;
    b.box(white, x, 2.2, -4.17, 0.149, 4.33, 0.204);
    b.box(0x43647a, x, 2.2, -4.065, 0.069, 4.33, 0.037);
    b.box(ink, x, 4.19, 0, 0.24, 0.32, 9);
    b.box(white, x, 3.998, -1, 0.127, 0.074, 2.3);
  }
  b.box(ink, 0, 3.475, -4.06, 18, 0.197, 0.27);
  b.box(white, 0, 1.144, -4.06, 18, 0.061, 0.082);
  for (const s of sides) {
    const x = 3.26 * s;
    b.box(ink, x, 1.97, -3.86, 1.052, 3.94, 0.497);
    b.box(teal, x, 1.91, -3.6, 0.91, 3.82, 0.036);
    for (let i = 0; i < 3; i++)
      b.shape("box", yellow, x, 2.02 + i * 0.316, -3.558, 0.62, 0.166, 0.034, 0, 0, -0.44);
    b.box(ink, x, 0.287, -2.94, 2.43, 0.11, 0.642);
    b.box(ink, x, 0.774, -2.94, 2.43, 0.11, 0.631);
    for (const t of sides) b.box(steel, x + t * 1.12, 0.435, -2.94, 0.099, 0.89, 0.551);
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j < 2; j++) {
        const y = 0.437 + j * 0.479,
          a = x + 0.435 * i;
        disc(b, chrome, a, y, -2.94, 0.034, 0.321);
        for (const t of sides) disc(b, j ? ink : 0x405b70, a + t * 0.124, y, -2.94, 0.111, 0.095);
      }
    for (let i = 0; i < 3; i++)
      b.shape(
        "ball",
        [orange, teal, yellow][i],
        s * (4.91 + i * 0.7),
        0.39,
        -2.66,
        0.762,
        0.762,
        0.762,
      );
    b.post(white, s * 1.96, 0.309, -3.263, 0.269, 0.62);
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10;
      b.shape(
        "leaf",
        i % 2 ? 0x0b9873 : 0x73c95a,
        s * 1.96 + sin(a) * 0.214,
        0.963 + (i % 3) * 0.099,
        -3.263 + cos(a) * 0.214,
        0.216,
        1.01,
        0.16,
        0.594,
        a,
      );
    }
  }
  b.box(ink, -1.09, 2.519, -3.891, 1.982, 0.631, 0.08);
  b.sign("ORTEL", -1.09, 2.522, -3.842, 1.904, 0.566, "#18314a", "#ffda48");
  b.box(0xff6138, 1.09, 2.519, -3.891, 1.982, 0.631, 0.08);
  b.sign("ATHLETICS", 1.09, 2.522, -3.842, 1.904, 0.529, "#fa5a32", "#ffffff");
}

function studio(canvas: HTMLCanvasElement, e: Exercise) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const scene = new T.Scene();
  scene.background = new T.Color(0x9adaf4);
  scene.fog = new T.Fog(0xc2edff, 6, 26);
  const athleteRig = athlete(e === "boxing"),
    station = equipment(e);
  const subject = new T.Group();
  subject.position.y = 0.047;
  subject.add(athleteRig.root, station.root);
  const deck = model(gym);
  deck.traverse((o) => {
    o.castShadow = false;
  });
  const key = new T.DirectionalLight(0xffefd9, 2.16);
  key.position.set(3.5, 6, 3.1);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {
    left: -2.6,
    right: 2.6,
    top: 3.4,
    bottom: -1.9,
    near: 0.5,
    far: 14,
  });
  key.shadow.normalBias = 0.012;
  key.shadow.bias = -0.0003;
  renderer.shadowMap.type = T.PCFShadowMap;
  const rim = new T.DirectionalLight(0xa9f8ff, 1.1);
  rim.position.set(-2, 3, -4);
  scene.add(deck, subject, key, rim, new T.HemisphereLight(0xfff8ee, 0xffddbb, 1.61));
  // Width, height, focus height, azimuth and camera elevation per station.
  const [width, height, center, angle, pitch] = {
    bench: [3.47, 2.41, 0.863, 0.99, 0.34],
    deadlift: [3.31, 2.83, 1.14, 0.65, 0.167],
    squat: [3.32, 2.92, 1.19, 0.76, 0.144],
    pullups: [3.03, 4.028, 1.69, 0.49, 0.123],
    run: [3.1, 3.21, 1.27, 1.137, 0.139],
    rowing: [3.1, 2.3, 0.871, 1.29, 0.228],
    bike: [2.654, 2.957, 1.164, 1.196, 0.15],
    boxing: [2.85, 2.924, 1.16, 1.873, 0.126],
  }[e];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const camera = new T.PerspectiveCamera(34, 1, 0.08, 64);
  function resize(w: number, h: number, dpr: number, eco: boolean) {
    renderer.setDrawingBufferSize(w, h, dpr);
    renderer.shadowMap.enabled = !eco;
    const compact = h <= 560,
      top = compact ? 59 : 88,
      bottom = compact ? 102 : 180;
    const space = Math.max(h * 0.49, h - top - bottom);
    camera.aspect = w / h;
    const distance =
      Math.max(width / camera.aspect, (height * h) / space) /
      (2 * Math.tan((camera.fov * PI) / 360));
    camera.position.set(0, center + distance * sin(pitch), distance * cos(pitch));
    camera.lookAt(0, center, 0);
    camera.setViewOffset(w, h, 0, (bottom - top) * 0.5, w, h);
  }
  let clock = 0;
  function draw(state: WorkoutState, dt: number) {
    clock += dt;
    subject.rotation.y = angle + (reduced ? 0 : 0.073 * sin(clock * 0.51));
    athleteRig.pose(state, clock, station, reduced);
    renderer.render(scene, camera);
  }
  subject.rotation.y = angle;
  athleteRig.pose(newSet(e), 0, station, reduced);
  return {
    train: athleteRig.train,
    resize,
    redraw: () => renderer.render(scene, camera),
    draw,
    dispose() {
      release(scene);
      renderer.dispose();
    },
  };
}

type Props = {
  exercise: Exercise;
  journey?: Pick<Journey, "stats" | "best">;
  onExit: () => void;
  recover?: () => void;
  onFinish: (score: number, reps: number) => void;
  sound: boolean;
};
type Phase = "ready" | "playing" | "paused" | "complete" | "unavailable";

const bindings: Record<string, Action> = {
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  Space: "main",
  ArrowUp: "main",
  KeyW: "main",
};
const hints = { left: "A / ←", main: "Space", right: "D / →" };
const glyphs: Record<string, typeof Hand> = {
  Left: ArrowLeft,
  Right: ArrowRight,
  Pull: BicepsFlexed,
  Lower: Hand,
  Brace: Hand,
  Drive: ChevronsUp,
  Lock: Check,
  Push: Footprints,
  Ease: ArrowLeft,
  Jab: ArrowLeft,
  Cross: ArrowRight,
};

function session(
  canvas: HTMLCanvasElement,
  exercise: Exercise,
  callbacks: () => Props,
  show: (phase: Phase) => void,
  read: (s: WorkoutState) => void,
) {
  const view = studio(canvas, exercise);
  view.train(callbacks().journey?.stats.strength ?? 15);
  const held = new Map<string | number, Action>();
  let phase: Phase = "ready",
    s = newSet(exercise),
    updated = 0,
    ctx: AudioContext | undefined;
  const frames = activityFrames(canvas, { ...view, tick, suspend: pause });
  function chime(freq: number) {
    if (!callbacks().sound || !ctx || ctx.state !== "running") return;
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.frequency.value = freq;
    oscillator.type = "triangle";
    gain.gain.value = 0.085;
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + 0.19);
  }
  function change(next: Phase) {
    phase = next;
    show(next);
    read({ ...s });
    frames.setMode(next === "playing" ? "active" : next === "ready" ? "preview" : "still");
  }
  function tick(now: number, dt: number) {
    const oldScore = s.score;
    if (phase === "playing") advance(s, dt);
    view.draw(s, Math.min(0.1, dt));
    if (s.time === duration) {
      change("complete");
      chime(1047);
      callbacks().onFinish(s.score, s.reps);
      return;
    }
    if (oldScore !== s.score) chime(659);
    if (phase === "playing" && now - updated >= 32) {
      read({ ...s });
      updated = now;
    }
  }
  function start(restart = false) {
    const rest = callbacks().recover;
    if (phase === "complete" && rest) return rest();
    if (callbacks().sound && typeof AudioContext !== "undefined") {
      try {
        ctx ??= new AudioContext();
        void ctx.resume().catch(() => {});
      } catch {
        /* Sound is optional. */
      }
    }
    if (restart || phase === "complete") {
      s = newSet(exercise);
      view.train(callbacks().journey?.stats.strength ?? 15);
    }
    canvas.focus({ preventScroll: true });
    change("playing");
  }
  function releaseKey(id: number | string) {
    const key = held.get(id);
    held.delete(id);
    if (!key || phase !== "playing") return;
    for (const other of held.values()) if (other === key) return;
    const old = s.score;
    input(s, key, false);
    if (old !== s.score) chime(784);
  }
  function pause() {
    if (phase !== "playing") return;
    held.clear();
    // Halting a hold is not a scored release. Resume with the same stroke.
    s.left = s.main = s.right = false;
    change("paused");
  }
  function press(id: number | string, action: Action) {
    if (phase !== "playing" || held.has(id)) return;
    held.set(id, action);
    const old = s.score;
    input(s, action, true);
    if (old !== s.score) chime(784);
    read({ ...s });
  }
  function keydown(e: KeyboardEvent) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if ((e.code === "Enter" || e.code === "Space") && e.target instanceof HTMLButtonElement) return;
    if (!bindings[e.code] && !["Escape", "KeyP", "Enter"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.repeat) return;
    if (e.code === "Escape") {
      if (phase === "playing") pause();
      else callbacks().onExit();
      return;
    }
    if (e.code === "KeyP") {
      if (phase === "paused") start();
      else pause();
      return;
    }
    if (phase !== "playing") {
      if (e.code === "Space" || e.code === "Enter") start();
      return;
    }
    if (bindings[e.code]) press(e.code, bindings[e.code]);
  }
  const keyup = (e: KeyboardEvent) => releaseKey(e.code);
  window.addEventListener("keydown", keydown, true);
  window.addEventListener("keyup", keyup);
  window.addEventListener("blur", pause);
  change("ready");
  return {
    start,
    press,
    releaseKey,
    pause,
    dispose() {
      frames.dispose();
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener("keyup", keyup);
      window.removeEventListener("blur", pause);
      void ctx?.close().catch(() => {});
      view.dispose();
    },
  };
}

export default function Workout(props: Props) {
  return <Station key={props.exercise} {...props} />;
}

function Station(props: Props) {
  const { exercise, onExit } = props;
  const current = useRef(props);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<ReturnType<typeof session> | null>(null);
  const [phase, setPhase] = useState<Phase>("ready");
  const [state, setState] = useState(() => newSet(exercise));
  const [previous, setPrevious] = useState(props.journey);
  const [best, setBest] = useState(props.journey?.best[exercise] ?? 0);
  useEffect(() => {
    current.current = props;
  }, [props]);
  useEffect(() => {
    const el = canvas.current!;
    function lost() {
      game.current?.dispose();
      game.current = null;
      setPhase("unavailable");
    }
    el.addEventListener("webglcontextlost", lost);
    try {
      game.current = session(el, exercise, () => current.current, setPhase, setState);
      el.focus({ preventScroll: true });
    } catch (error) {
      console.error("Workout", error);
      lost();
    }
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      game.current?.dispose();
      game.current = null;
    };
  }, [exercise]);
  const station = stations[exercise],
    cue = meter(state);
  const ready = phase === "ready",
    playing = phase === "playing",
    done = phase === "complete";
  const time = Math.ceil(duration - state.time);
  const result = setProgress(state, best);
  const gains = lifts[exercise]
    .map((key) => ({
      key,
      gain: (props.journey?.stats[key] ?? 0) - (previous?.stats[key] ?? 0),
    }))
    .filter(({ gain }) => gain > 0);
  const before = previous?.stats;
  const after = props.journey?.stats;
  function resume() {
    if (done && !props.recover) {
      setPrevious(props.journey);
      setBest(Math.max(best, state.score, props.journey?.best[exercise] ?? 0));
    }
    game.current?.start(done);
  }
  const isHold = exercise === "bench" || exercise === "pullups" || exercise === "rowing";
  return (
    <section className="workout" aria-label={station.name}>
      <canvas ref={canvas} tabIndex={-1} aria-label={station.name + " training deck"} />
      {ready || playing ? (
        <>
          <div className="wo-top">
            <div className="wo-score">
              <strong>
                <Trophy size={17} />
                {String(state.score).padStart(4, "0")}
              </strong>
              <span>{ready ? "Goal " + result.target : state.reps + " " + station.unit}</span>
              <progress
                aria-label="Set score target"
                value={Math.min(result.target, state.score)}
                max={result.target}
              />
            </div>
            <div className="wo-time" data-end={time <= 5}>
              <Activity size={19} />
              {time}s
            </div>
            <div className="wo-tools">
              {playing && (
                <button title="Pause" aria-label="Pause" onClick={() => game.current?.pause()}>
                  <Pause fill="currentColor" />
                </button>
              )}
              <button title="Exit workout" aria-label="Exit workout" onClick={onExit}>
                <X />
              </button>
            </div>
          </div>
          {ready ? (
            <div className="wo-intro">
              <h1>{station.name}</h1>
              <button className="wo-primary" onClick={() => game.current?.start()}>
                <Play fill="currentColor" /> Start set
              </button>
            </div>
          ) : (
            <>
              {state.flash > 0 && (
                <div
                  className="wo-flash"
                  data-good={state.points > 0}
                  key={state.score + state.feedback}
                >
                  {state.feedback} {state.points > 0 && "+" + state.points}
                </div>
              )}
              <div className="wo-console">
                <div className="wo-meter">
                  <div>
                    <strong role="status">{cue.title}</strong>
                    <span>{cue.detail || station.name}</span>
                  </div>
                  <div
                    className="wo-track"
                    role="meter"
                    aria-label={cue.title}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(cue.pos * 100)}
                    aria-valuetext={
                      Math.round(cue.pos * 100) +
                      "%, target " +
                      Math.round(cue.low * 100) +
                      " to " +
                      Math.round(cue.high * 100) +
                      "%"
                    }
                  >
                    <i
                      style={{ left: cue.low * 100 + "%", width: (cue.high - cue.low) * 100 + "%" }}
                    />
                    <b style={{ left: cue.pos * 100 + "%" }} />
                  </div>
                </div>
                <div className="wo-actions">
                  {station.actions.map(([action, label]) => {
                    const Icon = glyphs[label];
                    const text = isHold ? (state.main ? "Release" : "Hold") : label;
                    return (
                      <button
                        key={action}
                        title={label + " (" + hints[action] + ")"}
                        aria-label={isHold ? text + ": " + label : label}
                        aria-pressed={isHold ? state.main : undefined}
                        data-lit={cue.active === action || state[action]}
                        onPointerDown={(ev) => {
                          if (ev.button !== 0) return;
                          ev.preventDefault();
                          ev.currentTarget.setPointerCapture(ev.pointerId);
                          game.current?.press(ev.pointerId, action);
                        }}
                        onPointerUp={(ev) => game.current?.releaseKey(ev.pointerId)}
                        onPointerCancel={(ev) => game.current?.releaseKey(ev.pointerId)}
                        onLostPointerCapture={(ev) => game.current?.releaseKey(ev.pointerId)}
                        onKeyDown={(ev) => {
                          if (ev.code === "Space" || ev.code === "Enter") {
                            ev.preventDefault();
                            game.current?.press(ev.code, action);
                          }
                        }}
                        onClick={(ev) => {
                          if (!ev.detail) {
                            if (isHold && state.main) return game.current?.releaseKey("virtual");
                            game.current?.press("virtual", action);
                            if (!isHold) game.current?.releaseKey("virtual");
                          }
                        }}
                      >
                        <Icon strokeWidth={2.7} />
                        {text}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </>
      ) : (
        <div className="wo-scrim">
          <div className="wo-panel" role="status">
            <span>{station.name}</span>
            <h2>
              {done
                ? result.record
                  ? "New best"
                  : "Set complete"
                : phase === "paused"
                  ? "Paused"
                  : "3D unavailable"}
            </h2>
            {phase !== "unavailable" && (
              <>
                <div className="wo-totals">
                  <div>
                    <strong>{state.score}</strong>Points
                  </div>
                  <div>
                    <strong>{state.reps}</strong>
                    {station.unit}
                  </div>
                  <div>
                    <strong>{state.longest}</strong>Streak
                  </div>
                </div>
                <div className="wo-review">
                  <div>
                    <span>Score target</span>
                    <strong>
                      {state.score} / {result.target}
                    </strong>
                  </div>
                  <progress aria-label="Score target" value={result.fraction} max={1} />
                  <div>
                    <span>{state.perfect} perfect</span>
                    <strong>{result.accuracy}% accuracy</strong>
                  </div>
                  {done && gains.length > 0 && (
                    <div className="wo-gains">
                      {gains.map(({ key, gain }) => (
                        <span key={key}>
                          {key} +{gain}
                        </span>
                      ))}
                    </div>
                  )}
                  {done && before && after && after.cycling > before.cycling && (
                    <div className="wo-impact">
                      <span>Bike launch · dry, stock</span>
                      <strong>
                        {launchComparison(after.cycling, undefined, before.cycling)} m/s²
                      </strong>
                    </div>
                  )}
                  {done && before && after && after.endurance > before.endurance && (
                    <div className="wo-impact">
                      <span>Sprint to empty</span>
                      <strong>
                        {sprintTank(before.endurance)} → {sprintTank(after.endurance)} s
                      </strong>
                    </div>
                  )}
                </div>
                <button className="wo-primary" onClick={resume}>
                  {done ? <RotateCcw /> : <Play fill="currentColor" />}
                  {done ? (props.recover ? "Recover" : "New set") : "Resume"}
                </button>
                {!done && (
                  <button className="wo-text" onClick={() => game.current?.start(true)}>
                    Restart
                  </button>
                )}
              </>
            )}
            <button className="wo-text" onClick={onExit}>
              Exit workout
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
