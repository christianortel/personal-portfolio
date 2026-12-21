import * as T from "three";
import { armSolver, createRig, pedalPitch, physique, type Joint, type Part } from "./rig";
import { shadowTexture } from "./shapes";
import type { Rider } from "./vehicleLod";

const skin = 0xffb98f,
  blush = 0xe89173,
  ink = 0x191924,
  ivory = 0xfffaf1,
  navy = 0x1e3254,
  lapel = 0x324c73,
  cloth = 0x273c5a,
  leather = 0xb65729,
  saddle = 0xd77936,
  edge = 0x73341f,
  thread = 0xffbf73,
  brass = 0xffc25a;
const sides = [-1, 1];

// The street and training kits share a face, including the expression pivots.
export function portrait(head: Part, joint: Joint) {
  const eyes = joint(head.bone, "eyelids", 0, 0.033, 0.398);
  const gaze = joint(eyes.bone, "gaze", 0, 0, 0);
  const brows = joint(head.bone, "brows", 0, 0, 0);
  const smile = joint(head.bone, "smile", 0, 0, 0);
  const hair = 0x503022,
    chestnut = 0x69432c;
  head.form(
    skin,
    [
      [-0.456, 0.113, 0.139, 0.168],
      [-0.444, 0.164, 0.187, 0.169],
      [-0.416, 0.206, 0.231, 0.155],
      [-0.382, 0.252, 0.285, 0.111],
      [-0.35, 0.293, 0.319, 0.061],
      [-0.311, 0.332, 0.344, 0.023],
      [-0.26, 0.362, 0.362, 0.018],
      [-0.128, 0.428, 0.39],
      [0.1, 0.443, 0.396],
      [0.26, 0.419, 0.37],
      [0.37, 0.32, 0.31],
      [0.405, 0.18, 0.19],
    ],
    0.69,
    64,
    (p) => {
      if (p.y > -0.3 || p.z < 0.25) return;
      // A recessed central groove between the two chin planes. Continue the
      // notch through the bottom silhouette so it reads in three-quarter view.
      const groove = Math.exp(-((p.x / 0.049) ** 2));
      const lobe = Math.exp(-(((abs(p.x) - 0.085) / 0.056) ** 2));
      p.z += (0.015 * lobe - 0.054 * groove) * Math.exp(-(((p.y + 0.4) / 0.058) ** 2));
      p.y += 0.029 * groove * smoothstep(-p.y, 0.39, 0.456);
    },
  );
  head.line(
    0x9f503b,
    0.017,
    [
      [0, -0.332, 0.371],
      [0, -0.365, 0.359],
      [0, -0.399, 0.345],
      [0, -0.425, 0.321],
    ],
    0.08,
  );
  // A tight fade at the nape and temples, under the swept-up top.
  head.form(
    0x896047,
    [
      [-0.285, 0.25, 0.12, -0.207],
      [-0.22, 0.365, 0.189, -0.188],
      [-0.075, 0.441, 0.24, -0.17],
      [0.135, 0.463, 0.298, -0.128],
      [0.33, 0.417, 0.312, -0.075],
      [0.455, 0.342, 0.303, -0.046],
    ],
    0.68,
    24,
  );
  head.form(
    hair,
    [
      [0.114, 0.441, 0.27, -0.118],
      [0.2, 0.469, 0.323, -0.124],
      [0.255, 0.47, 0.373, -0.079],
      [0.35, 0.452, 0.421, -0.024],
      [0.468, 0.396, 0.371, 0.002],
      [0.542, 0.29, 0.292, 0.027, 0.022],
      [0.583, 0.153, 0.16, 0.073, 0.045],
    ],
    0.76,
    24,
  );
  // Uneven swept locks rise from a shallow widow's peak, then fold back.
  for (const [x, base, top, sweep, tone] of [
    [-0.34, 0.31, 0.51, 0.115, hair],
    [-0.25, 0.33, 0.573, 0.139, chestnut],
    [-0.141, 0.308, 0.632, 0.172, 0x603b29],
    [-0.033, 0.278, 0.646, 0.18, 0x70472e],
    [0.085, 0.307, 0.664, 0.146, 0x5d3928],
    [0.21, 0.308, 0.592, 0.12, chestnut],
    [0.321, 0.287, 0.522, 0.079, hair],
  ]) {
    const z = 0.42 - 0.88 * x * x;
    const h = top - base;
    head.form(
      tone,
      [
        [base, 0.049, 0.052, z - 0.08, x],
        [base + h * 0.18, 0.107, 0.117, z - 0.106, x - 0.007],
        [base + h * 0.46, 0.133, 0.172, z - 0.141, x + sweep * 0.14],
        [base + h * 0.74, 0.117, 0.175, z - 0.184, x + sweep * 0.47],
        [top - 0.024, 0.068, 0.117, z - 0.223, x + sweep * 0.82],
        [top, 0.019, 0.036, z - 0.293, x + sweep],
      ],
      0.9,
      12,
    );
    head.line(
      0x926042,
      0.008,
      [
        [x - 0.015, base + h * 0.21, z + 0.011],
        [x + sweep * 0.14, base + h * 0.46, z + 0.032],
        [x + sweep * 0.47, base + h * 0.74, z - 0.009],
        [x + sweep * 0.82, top - 0.024, z - 0.107],
      ],
      0.04,
    );
  }
  head.oval(skin, [0, 0.002, 0.395], [0.085, 0.197, 0.084], [-0.18, 0, 0]);
  head.oval(0xf7a77d, [0, -0.076, 0.392], [0.125, 0.104, 0.126]);
  head.oval(0xffc39a, [0, -0.062, 0.423], [0.101, 0.071, 0.076]);
  smile.form(
    0x56212a,
    [
      [-0.27, 0.045, 0.017, 0.371],
      [-0.254, 0.103, 0.023, 0.372],
      [-0.222, 0.15, 0.027, 0.374],
      [-0.172, 0.179, 0.024, 0.376],
      [-0.163, 0.162, 0.015, 0.373],
    ],
    0.72,
  );
  smile.line(
    ivory,
    0.024,
    [
      [-0.157, -0.169, 0.39],
      [-0.087, -0.186, 0.399],
      [0, -0.191, 0.402],
      [0.087, -0.184, 0.399],
      [0.157, -0.164, 0.39],
    ],
    0.36,
  );
  smile.line(
    0xe58d73,
    0.012,
    [
      [-0.116, -0.245, 0.373],
      [0.002, -0.273, 0.382],
      [0.115, -0.242, 0.373],
    ],
    0.12,
  );
  head.line(brass, 0.017, [
    [-0.056, 0.08, 0.438],
    [0, 0.098, 0.458],
    [0.056, 0.08, 0.438],
  ]);
  for (const s of sides) {
    head.oval(skin, [s * 0.436, -0.058, 0.006], [0.158, 0.239, 0.194]);
    head.oval(blush, [s * 0.489, -0.051, 0.028], [0.059, 0.146, 0.111]);
    head.line(
      0xffc79d,
      0.014,
      [
        [s * 0.477, -0.119, 0.061],
        [s * 0.49, -0.026, 0.091],
        [s * 0.459, 0.023, 0.077],
      ],
      0.15,
    );
    head.oval(0xb76348, [s * 0.034, -0.102, 0.437], [0.023, 0.013, 0.019]);
    head.oval(0xffac89, [s * 0.267, -0.127, 0.334], [0.173, 0.087, 0.053], [0, s * 0.39, 0]);
    brows.line(
      chestnut,
      0.024,
      [
        [s * 0.083, 0.168, 0.389],
        [s * 0.165, 0.204 - s * 0.008, 0.383],
        [s * 0.241, 0.205 - s * 0.008, 0.366],
        [s * 0.312, 0.174, 0.346],
      ],
      0.18,
    );
    head.line(
      0xd78061,
      0.011,
      [
        [s * 0.165, -0.15, 0.386],
        [s * 0.19, -0.17, 0.38],
        [s * 0.198, -0.21, 0.372],
      ],
      0.08,
    );
    // The open lenses leave the eyelids and irises visible from oblique angles.
    eyes.oval(ivory, [s * 0.191, 0, 0], [0.201, 0.133, 0.044]);
    eyes.line(
      0x56352c,
      0.01,
      [
        [s * 0.094, 0.012, 0.017],
        [s * 0.146, 0.055, 0.028],
        [s * 0.216, 0.063, 0.03],
        [s * 0.266, 0.039, 0.023],
        [s * 0.294, 0.005, 0.011],
      ],
      0.08,
    );
    gaze.oval(0x243c52, [s * 0.188, 0, 0.021], [0.105, 0.124, 0.024]);
    gaze.oval(0x63add0, [s * 0.188, -0.014, 0.031], [0.087, 0.091, 0.016]);
    gaze.oval(ink, [s * 0.188, 0.004, 0.039], [0.067, 0.087, 0.015]);
    gaze.oval(0xffffff, [s * 0.188 - 0.016, 0.028, 0.049], [0.027, 0.028, 0.009]);
    gaze.oval(0xc3edff, [s * 0.188 + 0.021, -0.021, 0.047], [0.012, 0.012, 0.006]);
    eyes.line(
      0xb96549,
      0.007,
      [
        [s * 0.13, -0.053, 0.009],
        [s * 0.202, -0.065, 0.012],
        [s * 0.28, -0.025, 0.014],
      ],
      0.12,
    );
    head.line(0xe4ad6b, 0.012, [
      [s * 0.046, 0.083, 0.442],
      [s * 0.054, -0.009, 0.445],
      [s * 0.105, -0.073, 0.444],
      [s * 0.214, -0.087, 0.435],
      [s * 0.317, -0.067, 0.415],
      [s * 0.367, 0.001, 0.391],
      [s * 0.38, 0.099, 0.38],
    ]);
    head.line(ink, 0.027, [
      [s * 0.041, 0.062, 0.445],
      [s * 0.074, 0.125, 0.441],
      [s * 0.183, 0.147, 0.439],
      [s * 0.301, 0.14, 0.418],
      [s * 0.392, 0.111, 0.378],
      [s * 0.366, 0.029, 0.393],
    ]);
    head.line(ink, 0.021, [
      [s * 0.382, 0.1, 0.383],
      [s * 0.444, 0.096, 0.271],
      [s * 0.468, 0.071, 0.043],
      [s * 0.465, 0.017, -0.066],
    ]);
    head.box(brass, [s * 0.379, 0.108, 0.404], [0.037, 0.016, 0.015]);
    head.box(brass, [s * 0.458, 0.09, 0.22], [0.017, 0.019, 0.049]);
  }
  return (
    time: number,
    reduced: boolean,
    horizontal: number,
    vertical: number,
    expression: number,
  ) => {
    const cycle = time % 8.7;
    const beat = cycle < 4 ? cycle - 2.21 : cycle < 6 ? cycle - 5.87 : cycle - 6.16;
    const openness = reduced ? 1 : smoothstep(abs(beat), 0.017, beat < 0 ? 0.084 : 0.135);
    eyes.bone.scale.y = 0.045 + 0.955 * openness;
    eyes.bone.position.y = 0.023 + 0.01 * openness;
    gaze.bone.position.set(reduced ? 0 : horizontal, reduced ? 0 : vertical, 0);
    const mood = reduced ? 0 : expression;
    brows.bone.position.y = 0.021 * mood - 0.009 * (1 - openness);
    brows.bone.rotation.z = 0.042 * mood;
    // Keep the top teeth anchored while the jaw opens or sets under effort.
    smile.bone.scale.set(1 + 0.073 * mood, 1 + 0.23 * mood, 1);
    smile.bone.position.y = 0.17 * (smile.bone.scale.y - 1);
  };
}

function tailoring(coat: Part) {
  coat.form(navy, [
    [-0.035, 0.332, 0.195],
    [0.005, 0.381, 0.231],
    [0.29, 0.345, 0.22],
    [0.594, 0.386, 0.248],
    [0.699, 0.401, 0.23],
    [0.765, 0.309, 0.19],
    [0.798, 0.179, 0.155],
  ]);
  coat.form(skin, [
    [0.735, 0.144, 0.137],
    [0.915, 0.155, 0.153],
  ]);
  coat.form(ivory, [
    [0.726, 0.204, 0.204],
    [0.805, 0.18, 0.181],
    [0.833, 0.157, 0.155],
  ]);
  coat.panel(0xe4effb, 0.251, [
    [-0.188, 0.755],
    [0.188, 0.755],
    [0, 0.261],
  ]);
  coat.panel(0x27426a, 0.26, [
    [0, 0.736],
    [-0.061, 0.679],
    [-0.029, 0.627],
    [-0.056, 0.4],
    [0, 0.282],
    [0.056, 0.4],
    [0.029, 0.627],
    [0.061, 0.679],
  ]);
  for (let i = 0; i < 5; i++)
    coat.box(0x76a5c9, [0, 0.435 + 0.043 * i, 0.266], [0.069, 0.013, 0.009], 0.44);
  coat.oval(0x3c5982, [0, 0.677, 0.266], [0.098, 0.084, 0.038]);
  for (const s of sides) {
    coat.panel(ivory, 0.274, [
      [0, 0.724],
      [s * 0.138, 0.803],
      [s * 0.177, 0.738],
      [s * 0.09, 0.603],
    ]);
    coat.panel(lapel, 0.276, [
      [s * 0.159, 0.796],
      [s * 0.264, 0.683],
      [s * 0.186, 0.651],
      [s * 0.249, 0.613],
      [0, 0.204],
    ]);
    coat.line(0x48648b, 0.007, [
      [s * 0.157, 0.789, 0.281],
      [s * 0.11, 0.57, 0.281],
      [0, 0.205, 0.281],
    ]);
    coat.box(lapel, [s * 0.234, 0.143, 0.226], [0.166, 0.043, 0.024], s * 0.075);
    coat.line(edge, 0.048, [
      [s * 0.273, 0.15, -0.194],
      [s * 0.345, 0.191, 0.028],
      [s * 0.317, 0.319, 0.216],
      [s * 0.293, 0.651, 0.236],
      [s * 0.296, 0.779, 0.126],
      [s * 0.296, 0.791, -0.102],
      [s * 0.275, 0.705, -0.243],
    ]);
    coat.line(leather, 0.033, [
      [s * 0.323, 0.301, 0.235],
      [s * 0.293, 0.651, 0.26],
      [s * 0.295, 0.799, 0.133],
      [s * 0.294, 0.806, -0.114],
      [s * 0.276, 0.728, -0.248],
    ]);
    coat.box(brass, [s * 0.307, 0.398, 0.284], [0.091, 0.068, 0.025]);
    coat.box(edge, [s * 0.307, 0.398, 0.3], [0.058, 0.036, 0.012]);
  }
  coat.box(brass, [0.158, 0.567, 0.29], [0.065, 0.055, 0.016], -0.12);
  coat.box(0x50af63, [0.158, 0.567, 0.3], [0.054, 0.045, 0.012], -0.12);
  coat.box(ivory, [0.158, 0.567, 0.307], [0.026, 0.009, 0.004], -0.12);
  for (const y of [0.072, 0.21]) coat.oval(0x647b94, [0.012, y, 0.245], [0.04, 0.04, 0.024]);
}

function backpack(pack: Part) {
  pack.line(edge, 0.027, [
    [-0.116, 0.681, -0.312],
    [-0.086, 0.777, -0.315],
    [0.086, 0.777, -0.315],
    [0.116, 0.681, -0.312],
  ]);
  pack.form(
    leather,
    [
      [0.045, 0.269, 0.105, -0.344],
      [0.095, 0.329, 0.152, -0.344],
      [0.56, 0.318, 0.15, -0.34],
      [0.683, 0.289, 0.121, -0.338],
    ],
    0.36,
  );
  pack.form(
    edge,
    [
      [0.044, 0.271, 0.115, -0.35],
      [0.07, 0.316, 0.15, -0.35],
      [0.129, 0.337, 0.155, -0.344],
    ],
    0.35,
  );
  pack.form(
    0xc86731,
    [
      [0.134, 0.241, 0.041, -0.497],
      [0.167, 0.27, 0.069, -0.497],
      [0.348, 0.269, 0.068, -0.497],
      [0.383, 0.244, 0.061, -0.497],
    ],
    0.35,
  );
  pack.box(edge, [0, 0.325, -0.568], [0.411, 0.023, 0.015]);
  pack.box(brass, [-0.131, 0.302, -0.582], [0.029, 0.067, 0.016], -0.26);
  pack.form(
    edge,
    [
      [0.396, 0.222, 0.042, -0.46],
      [0.457, 0.33, 0.175, -0.352],
      [0.542, 0.331, 0.172, -0.35],
    ],
    0.36,
  );
  pack.form(
    saddle,
    [
      [0.415, 0.216, 0.048, -0.469],
      [0.475, 0.337, 0.187, -0.347],
      [0.647, 0.33, 0.179, -0.342],
      [0.714, 0.28, 0.135, -0.339],
      [0.73, 0.211, 0.102, -0.339],
    ],
    0.38,
  );
  pack.line(thread, 0.006, [
    [-0.281, 0.51, -0.524],
    [-0.219, 0.469, -0.538],
    [0, 0.451, -0.535],
    [0.219, 0.469, -0.538],
    [0.281, 0.51, -0.524],
  ]);
  pack.box(edge, [0, 0.576, -0.535], [0.102, 0.102, 0.018], Math.PI / 4);
  pack.box(0xf29c4d, [0, 0.576, -0.548], [0.074, 0.074, 0.011], Math.PI / 4);
  // Inlaid compass and a welt around the front pocket.
  pack.oval(brass, [0, 0.576, -0.565], [0.083, 0.083, 0.012]);
  pack.oval(ink, [0, 0.576, -0.574], [0.064, 0.064, 0.008]);
  pack.box(ivory, [0, 0.576, -0.581], [0.012, 0.052, 0.006], -0.45);
  pack.line(edge, 0.008, [
    [-0.256, 0.34, -0.545],
    [-0.25, 0.18, -0.551],
    [-0.18, 0.149, -0.558],
    [0.18, 0.149, -0.558],
    [0.25, 0.18, -0.551],
    [0.256, 0.34, -0.545],
  ]);
  for (const s of sides) {
    const x = s * 0.19;
    pack.line(edge, 0.012, [
      [s * 0.33, 0.124, -0.415],
      [s * 0.332, 0.276, -0.417],
      [s * 0.324, 0.468, -0.408],
      [s * 0.336, 0.64, -0.413],
    ]);
    pack.box(0x9a4525, [s * 0.327, 0.247, -0.317], [0.033, 0.227, 0.169]);
    pack.box(saddle, [s * 0.343, 0.324, -0.318], [0.031, 0.075, 0.18]);
    pack.oval(brass, [s * 0.363, 0.323, -0.32], [0.013, 0.038, 0.038]);
    pack.box(edge, [x, 0.482, -0.536], [0.084, 0.385, 0.032]);
    pack.box(0x9c4622, [x, 0.488, -0.554], [0.061, 0.354, 0.016]);
    pack.line(edge, 0.039, [
      [x, 0.645, -0.524],
      [x, 0.724, -0.447],
      [x, 0.733, -0.284],
      [x, 0.697, -0.223],
    ]);
    pack.box(edge, [x, 0.275, -0.571], [0.079, 0.221, 0.023]);
    for (const sign of sides) {
      pack.box(brass, [x + sign * 0.05, 0.398, -0.592], [0.018, 0.117, 0.019]);
      pack.box(brass, [x, 0.398 + sign * 0.05, -0.592], [0.102, 0.018, 0.019]);
      pack.box(thread, [x + sign * 0.026, 0.577, -0.566], [0.006, 0.175, 0.007]);
    }
    pack.box(brass, [x, 0.414, -0.598], [0.016, 0.068, 0.016]);
    pack.oval(brass, [x, 0.206, -0.589], [0.032, 0.032, 0.018]);
    for (let i = 0; i < 6; i++)
      pack.box(thread, [s * (0.019 + 0.039 * i), 0.179, -0.569], [0.022, 0.007, 0.009]);
  }
}

function sleeves(arm: Part, elbow: Part, hand: Part, s: number) {
  arm.form(
    navy,
    [
      [-0.36, 0.095, 0.105],
      [-0.32, 0.116, 0.126],
      [-0.087, 0.137, 0.157],
      [0.009, 0.128, 0.141],
      [0.078, 0.085, 0.101],
      [0.096, 0.044, 0.045],
    ],
    0.82,
    12,
  );
  elbow.form(
    navy,
    [
      [-0.29, 0.099, 0.113],
      [-0.247, 0.107, 0.12],
      [-0.051, 0.116, 0.126],
      [0.027, 0.111, 0.116],
      [0.071, 0.087, 0.083],
    ],
    0.78,
    12,
  );
  elbow.form(
    ivory,
    [
      [-0.331, 0.094, 0.102],
      [-0.281, 0.1, 0.11],
    ],
    0.7,
    12,
  );
  for (let i = 0; i < 3; i++)
    elbow.oval(0x587393, [s * 0.105, -0.245 + i * 0.045, -0.024], [0.023, 0.032, 0.032]);
  hand.oval(skin, [0, -0.041, 0.008], [0.193, 0.218, 0.213]);
  hand.oval(0xfaaa7e, [-s * 0.058, -0.023, 0.078], [0.102, 0.138, 0.102], [0.36, 0, 0]);
}

function trousers(thigh: Part, shin: Part, shoe: Part, s: number) {
  thigh.form(
    cloth,
    [
      [-0.441, 0.092, 0.096],
      [-0.384, 0.14, 0.146],
      [-0.254, 0.149, 0.158],
      [-0.06, 0.17, 0.177],
      [0.042, 0.153, 0.141],
    ],
    0.73,
    12,
  );
  shin.form(
    cloth,
    [
      [-0.337, 0.127, 0.131],
      [-0.189, 0.139, 0.146, -0.01],
      [-0.048, 0.14, 0.148],
      [0.014, 0.135, 0.14],
      [0.079, 0.103, 0.098],
    ],
    0.71,
    12,
  );
  shin.form(
    0x405777,
    [
      [-0.339, 0.134, 0.137],
      [-0.278, 0.137, 0.142],
    ],
    0.66,
    12,
  );
  shin.line(0x3a5273, 0.008, [
    [s * 0.141, -0.262, 0],
    [s * 0.145, -0.153, -0.009],
    [s * 0.138, -0.031, 0],
  ]);
  shoe.form(
    0x2a2430,
    [
      [-0.116, 0.145, 0.212, 0.074],
      [-0.095, 0.167, 0.248, 0.074],
      [-0.074, 0.168, 0.249, 0.074],
    ],
    0.56,
  );
  shoe.form(
    0xe5b277,
    [
      [-0.078, 0.169, 0.247, 0.074],
      [-0.057, 0.165, 0.244, 0.074],
    ],
    0.56,
  );
  shoe.form(
    0x793b29,
    [
      [-0.059, 0.162, 0.241, 0.073],
      [0.009, 0.158, 0.227, 0.068],
      [0.042, 0.149, 0.195, 0.042],
      [0.106, 0.128, 0.127, -0.017],
    ],
    0.67,
  );
  shoe.oval(0x9c5032, [0, -0.007, 0.211], [0.297, 0.112, 0.201]);
  for (let i = 0; i < 3; i++)
    shoe.box(0xe3ae79, [0, 0.054 + 0.014 * i, 0.186 - 0.034 * i], [0.138, 0.017, 0.021]);
}

const segment = 0.462;
const upper = 0.32;
const forkTilt = -21 * T.MathUtils.DEG2RAD;
const spindleToAnkle = 0.013 + 0.116 * 0.7;
const { sin, cos, abs, acos, atan2, hypot } = Math;
const { lerp, smoothstep } = T.MathUtils;

// Local +Z faces forward. Hips carry both the spine and fixed-length leg chains.
export function character() {
  const root = new T.Group();
  const { joint, bind } = createRig(root);
  const frame = joint(root, "mount", 0, 0, 0).bone;
  const hips = joint(frame, "pelvis", 0, 0.99, 0, [0.565, 0.64, 0.63]);
  hips.oval(cloth, [0, 0.009, 0], [0.681, 0.259, 0.406]);
  const coat = joint(hips.bone, "spine", 0, -0.015, 0);
  const chest = joint(coat.bone, "jacket", 0, 0, 0, [0.575, 0.735, 0.58]);
  const pack = joint(coat.bone, "satchel", 0, 0, 0, [0.55, 0.69, 0.58]);
  const tag = joint(pack.bone, "zipper", 0.076, 0.224, -0.343);
  tag.box(brass, [0, -0.013, 0], [0.014, 0.026, 0.006]);
  tag.box(edge, [0, -0.039, -0.002], [0.018, 0.04, 0.009], -0.06);
  tag.oval(brass, [0, -0.044, -0.008], [0.007, 0.007, 0.003]);
  const head = joint(coat.bone, "head", 0, 0.765, 0.02);
  const express = portrait(head, joint);
  tailoring(chest);
  backpack(pack);
  const wristFlex = new T.Quaternion().setFromEuler(new T.Euler(-1.14, 0, 0));
  const limbs = sides.map((s) => {
    const suffix = s > 0 ? ".L" : ".R";
    const arm = joint(coat.bone, "shoulder" + suffix, s * 0.236, 0.492, 0);
    const sleeve = joint(arm.bone, "bicep" + suffix, 0, 0, 0, [0.575, 1, 0.575]);
    const elbow = joint(arm.bone, "elbow" + suffix, 0, -upper, 0);
    const cuff = joint(elbow.bone, "forearm" + suffix, 0, 0, 0, [0.525, 0.92, 0.525]);
    const hand = joint(elbow.bone, "wrist" + suffix, 0, -0.305, 0, [0.56, 0.61, 0.585]);
    sleeves(sleeve, cuff, hand, s);
    const thigh = joint(hips.bone, "hip" + suffix, s * 0.102, 0, 0);
    const quad = joint(thigh.bone, "quad" + suffix, 0, 0, 0, [0.607, segment / 0.38, 0.635]);
    const shin = joint(thigh.bone, "knee" + suffix, 0, -segment, 0);
    const calf = joint(shin.bone, "calf" + suffix, 0, 0, 0, [0.55, segment / 0.38, 0.58]);
    const shoe = joint(shin.bone, "ankle" + suffix, 0, -segment, 0, [0.49, 0.7, 0.616]);
    trousers(quad, calf, shoe, s);
    return {
      s,
      // The grips sweep back 28 degrees in the horizontal bind plane.
      handle: new T.Quaternion()
        .setFromEuler(new T.Euler(-forkTilt, s * 0.49, 0))
        .multiply(wristFlex),
      sleeve: sleeve.bone,
      cuff: cuff.bone,
      quad: quad.bone,
      calf: calf.bone,
      arm: arm.bone,
      elbow: elbow.bone,
      hand: hand.bone,
      thigh: thigh.bone,
      shin: shin.bone,
      shoe: shoe.bone,
    };
  });
  const suit = bind();
  head.bone.scale.set(0.284, 0.3, 0.302);
  function train(strength: number) {
    const build = physique(strength);
    chest.bone.scale.set(build.chest, 1, build.depth);
    pack.bone.position.z = -0.14 * (build.depth - 1);
    for (const { arm, sleeve, cuff, quad, calf, s } of limbs) {
      arm.position.x = s * 0.236 * build.chest;
      sleeve.scale.set(build.arm, 1, build.arm);
      cuff.scale.set(build.forearm, 1, build.forearm);
      quad.scale.set(build.thigh, 1, build.thigh);
      calf.scale.set(build.calf, 1, build.calf);
    }
  }
  const dyes = suit.geometry.getAttribute("color");
  const colors = [navy, lapel, cloth, leather, saddle].map((c) => new T.Color(c));
  const palette = new Int8Array(dyes.count).fill(-1);
  const tone = new T.Color();
  for (let i = 0; i < dyes.count; i++) {
    tone.fromBufferAttribute(dyes, i);
    palette[i] = colors.findIndex(
      (c) => Math.abs(c.r - tone.r) + Math.abs(c.g - tone.g) + Math.abs(c.b - tone.b) < 0.0001,
    );
  }
  function dress(id: number) {
    const swatches =
      [
        [navy, lapel, cloth, leather, saddle],
        [0x027064, 0x119786, 0x153744, 0xe28b34, 0xffbd52],
        [0xb13a32, 0xeb6340, 0x322942, 0x373354, 0x6b6492],
        [0xe9bb4a, 0xffdb70, 0x243349, 0x834723, 0xd3794c],
        [0xfff5de, 0xdca538, 0x172336, 0x66311f, 0xb57432],
      ][id] ?? [];
    const dye = swatches.map((n) => new T.Color(n));
    palette.forEach((k, i) => {
      if (dye[k]) dyes.setXYZ(i, dye[k].r, dye[k].g, dye[k].b);
    });
    dyes.needsUpdate = true;
  }
  const shade = new T.Mesh(
    new T.PlaneGeometry(1.18, 0.96),
    new T.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }),
  );
  shade.rotation.x = -Math.PI / 2;
  shade.position.y = 0.021;
  root.add(shade);

  const reach = armSolver();
  const target = new T.Vector3(),
    inverse = new T.Quaternion(),
    grip = new T.Quaternion(),
    angles = new T.Euler(),
    soleRotation = new T.Quaternion();
  let distance = 0,
    stride = 0,
    crank = 0,
    lastTime = 0,
    lastYaw = 0,
    bank = 0,
    lastBikeSpeed: number | undefined,
    transfer = 0,
    gait = 0,
    sprint = 0,
    wasMounted = false,
    landed = -1,
    lookAhead = 0,
    idleSince = 0;
  function pose(t: number, speed: number, riding: boolean, reduced: boolean, rider?: Rider) {
    const driving = !!rider && !rider.bike;
    const mounted = riding || !!rider;
    const elapsed = t - lastTime;
    const snap = mounted || reduced || !lastTime || elapsed > 0.15 || elapsed <= 0;
    const move = mounted ? 0 : smoothstep(abs(speed), 0, 3.25);
    const pace = mounted ? 0 : smoothstep(abs(speed), 4.2, 6.9);
    gait = snap ? move : T.MathUtils.damp(gait, move, 18, elapsed);
    sprint = snap ? pace : T.MathUtils.damp(sprint, pace, 12, elapsed);
    const run = sprint * gait;
    // Brace under deceleration, without carrying a jolt across mounts or a pause.
    const loaded = riding && !reduced && !rider?.boarding;
    if (!loaded || lastBikeSpeed === undefined || elapsed > 0.15) transfer = 0;
    else if (elapsed > 0)
      transfer = T.MathUtils.damp(
        transfer,
        T.MathUtils.clamp((lastBikeSpeed - speed) / (16 * elapsed), -1, 1),
        12,
        elapsed,
      );
    lastBikeSpeed = loaded ? speed : undefined;
    if (wasMounted && !mounted) landed = t;
    wasMounted = mounted;
    const landing = reduced || mounted ? 0 : 1 - smoothstep(t - landed, 0, 0.34);
    const boarding = reduced ? 0 : (rider?.boarding ?? 0);
    const stepOver = riding ? 4 * boarding * (1 - boarding) : 0;
    shade.visible = !mounted;
    // Match the vehicle's signed crank rotation, even on reverse and remount.
    if (riding) crank += distance / 0.45;
    else if (!mounted) stride += distance * lerp(3.12, 2.14, run);
    distance = 0;
    const swing = gait * cos(stride),
      roll = gait * sin(stride);
    const idle = reduced || mounted ? 0 : 1 - gait;
    const drive = riding && !reduced ? smoothstep(abs(speed), 0, 6) * (1 - boarding) : 0;
    const stroke = drive * (rider ? (rider.feet[1].y - rider.feet[0].y) / 0.34 : sin(crank));
    const push = drive * (rider ? (rider.feet[1].z - rider.feet[0].z) / 0.34 : -cos(crank));
    // Recover the steering angle in the inclined plane of the bar or wheel.
    const tilt = driving ? -70 * T.MathUtils.DEG2RAD : forkTilt;
    let steering = 0;
    if (rider) {
      target.subVectors(rider.hands[1], rider.hands[0]);
      steering = atan2(target.y * sin(tilt) - target.z * cos(tilt), target.x);
    }
    const delta = root.rotation.y - lastYaw;
    // Look into a turn and let the shoulders follow. Filter angular velocity
    // across the +/-pi seam, ignoring teleports and the first frame.
    if (reduced || !lastTime || elapsed > 0.15 || boarding) lookAhead = 0;
    else if (elapsed > 0) {
      const rate = atan2(sin(delta), cos(delta)) / elapsed;
      const focus = smoothstep(abs(speed), 0.2, 2);
      lookAhead = T.MathUtils.damp(
        lookAhead,
        T.MathUtils.clamp(rate * 0.39, -1, 1) * focus,
        9,
        elapsed,
      );
    }
    if (!riding || rider || reduced || elapsed > 0.15) bank = 0;
    else if (elapsed > 0) {
      const rate = atan2(sin(delta), cos(delta)) / elapsed;
      bank = T.MathUtils.damp(
        bank,
        T.MathUtils.clamp(-rate * speed * 0.012, -0.23, 0.23),
        10,
        elapsed,
      );
    }
    lastTime = t;
    lastYaw = root.rotation.y;
    if (mounted || move > 0.01 || reduced) idleSince = t;
    const greeting = (t - idleSince) % 16;
    const wave = idle * smoothstep(greeting, 0.42, 0.98) * (1 - smoothstep(greeting, 2.05, 2.62));
    const flutter = wave * sin((greeting - 1) * 11);
    const breath = idle * sin(t * 2.45);
    const shift = idle * sin(t * 1.23) * (1 - wave);
    const corner = mounted ? 0 : lookAhead;
    shade.scale.set(1 + 0.09 * abs(roll), 1 + 0.42 * abs(swing), 1);
    shade.material.opacity = 1 - 0.28 * run * swing ** 2;
    // Vehicle and walking roots sit at 0.105 and 0.133 respectively.
    frame.position.set(0, mounted ? -0.028 + (rider?.chassis.position.y ?? 0) : 0, 0);
    if (rider) frame.quaternion.copy(rider.chassis.quaternion);
    else frame.rotation.set(0, 0, bank);
    const balance = riding && !reduced ? frame.rotation.z * (1 - boarding) : 0;
    const lean = driving
      ? 0.04 + 0.32 * boarding
      : riding
        ? 0.41 - 0.19 * boarding + 0.08 * stepOver + 0.024 * stroke ** 2 + 0.074 * transfer
        : gait * (0.065 + 0.145 * run) + 0.15 * landing;
    const height =
      rider?.seat.y ?? (riding ? 1.092 : 0.99 - swing ** 2 * lerp(0.068, 0.024, run) - 0.025 * run);
    hips.bone.position.set(
      (rider?.seat.x ?? 0) +
        0.021 * roll +
        0.023 * shift +
        boarding * (driving ? 0.59 : 0.32) +
        0.014 * push -
        0.046 * balance,
      height +
        (driving ? 0.066 * boarding : 0.087 * stepOver - 0.095 * boarding) -
        0.082 * landing +
        0.005 * push ** 2,
      (rider?.seat.z ?? (riding ? -0.256 : 0)) - 0.019 * transfer,
    );
    coat.bone.position.y = driving ? -0.062 : -0.015 + 0.006 * breath;
    coat.bone.rotation.set(
      lean,
      0.098 * swing +
        0.09 * corner +
        0.038 * stroke -
        0.19 * boarding +
        (riding ? 0.56 * steering : 0),
      -0.033 * roll -
        0.017 * shift -
        corner * (0.059 + 0.074 * run) +
        0.03 * stroke -
        0.038 * push -
        0.24 * balance +
        0.1 * stepOver,
    );
    pack.bone.scale.setScalar(driving ? 0.001 : 1);
    pack.bone.position.y = 0.016 * roll * roll + 0.01 * run * roll + 0.018 * stroke ** 2;
    pack.bone.rotation.set(-0.04 * run * swing, 0.045 * swing, 0.042 * roll);
    tag.bone.rotation.z = 0.54 * swing + 0.1 * breath + 0.34 * corner + 0.26 * stroke;
    head.bone.position.set(0, driving ? 0.708 : 0.765, driving ? 0.068 : 0.02);
    if (mounted) inverse.copy(coat.bone.quaternion).invert();

    // Eyes acquire a point of interest a fraction before the head follows.
    const attention = idle * (1 - wave);
    const glance = attention * sin(t * 0.94) * smoothstep(sin(t * 1.38), -0.46, 0.84);
    const lead =
      attention * sin((t + 0.16) * 0.94) * smoothstep(sin((t + 0.16) * 1.38), -0.46, 0.84);
    head.bone.rotation.set(
      -lean * 0.82 + 0.018 * breath + 0.045 * wave * sin(greeting * 5) + 0.16 * boarding,
      0.175 * glance - 0.077 * swing + 0.31 * lookAhead,
      0.03 * glance + 0.024 * roll - 0.079 * wave - frame.rotation.z * 0.48 + 0.054 * corner,
    );
    express(
      t,
      reduced,
      0.027 * lead + 0.021 * lookAhead,
      0.006 * lead - 0.009 * boarding,
      wave + 0.29 * abs(glance) - 0.62 * run - 0.32 * drive,
    );

    for (let i = 0; i < limbs.length; i++) {
      const { s, arm, elbow, hand, thigh, shin, shoe } = limbs[i];
      let forward: number, ankleY: number, pitch: number;
      thigh.position.x =
        s * (riding ? 0.15 + (s < 0 ? 0.117 * stepOver : 0) : 0.102 + 0.049 * landing);
      let lateral = 0;
      if (mounted) {
        const foot = rider?.feet[i];
        const y = foot?.y ?? 0.282 + 0.17 * s * sin(crank);
        const z = foot?.z ?? -0.17 * s * cos(crank);
        if (riding && !boarding)
          lateral = (foot?.x ?? s * 0.15) - hips.bone.position.x - thigh.position.x;
        pitch = driving ? -0.28 : pedalPitch(y, z);
        // The platform top is 13 mm above the spindle along the shoe normal.
        forward =
          z -
          hips.bone.position.z -
          (driving ? 0 : 0.104 * cos(pitch) - spindleToAnkle * sin(pitch));
        ankleY = driving ? y : y + spindleToAnkle * cos(pitch) + 0.104 * sin(pitch);
        if (riding && boarding) {
          // Plant the near foot, then lift the other knee over the saddle.
          pitch *= 1 - boarding;
          forward = lerp(forward, s * 0.11, boarding) - (s < 0 ? 0.27 * stepOver : 0);
          ankleY = lerp(ankleY, 0.102, boarding) + (s < 0 ? 0.52 : 0.11) * stepOver;
        }
        if (rider) target.copy(rider.hands[i]);
        else target.set(s * 0.267, 1.1, 0.251);
        if (boarding) {
          const release = smoothstep(boarding, s < 0 ? 0.42 : 0.04, 1);
          target.x = lerp(target.x, hips.bone.position.x + s * 0.29, release);
          target.y = lerp(target.y, height + 0.09, release);
          target.z -= 0.18 * release;
        }
        target.sub(hips.bone.position).sub(coat.bone.position).applyQuaternion(inverse);
        // The grips sweep back, while the car's rim curves down at ten and two.
        angles.set(tilt, steering + (driving ? s * 1.03 : 0), 0);
        grip.setFromEuler(angles);
        if (riding) grip.multiply(limbs[i].handle);
        grip.premultiply(inverse);
        reach(arm, elbow, hand, target, grip, s);
      } else {
        const step = s * swing,
          lift = Math.max(0, -s * roll);
        forward =
          step * lerp(0.38, 0.51, run) - lift * lift * (0.05 + 0.185 * run) + 0.14 * s * landing;
        pitch = -0.25 * step + lift * (0.41 + 0.72 * run);
        // Roll from heel to toe, lifting the trailing foot during recovery.
        const sole = 0.081 * cos(pitch) + (pitch > 0 ? 0.19 : -0.09) * sin(pitch);
        ankleY = sole + 0.002 + lift * (0.103 + 0.137 * run) + run * 0.139 * step ** 4;
        arm.rotation.set(
          0.067 + step * (0.58 + 0.25 * run) + 0.38 * run + 0.028 * breath,
          0,
          s * (0.109 + 0.074 * run + 0.27 * landing),
          "ZXY",
        );
        elbow.rotation.set(-0.155 - 0.21 * gait - run * 0.92 + 0.087 * s * roll, 0, 0);
        hand.rotation.set(0.084 + 0.069 * step, 0, 0);
        if (s < 0 && wave) {
          arm.rotation.x = lerp(arm.rotation.x, -0.32, wave);
          arm.rotation.z -= wave * 1.24;
          elbow.rotation.z = -1.55 * wave + 0.32 * flutter;
          hand.rotation.z = -0.1 * wave + 0.29 * flutter;
        }
      }
      // Roll the knee plane with the hip-to-ankle offset. Cancel both leg
      // rotations at the ankle so weight transfer never tips the sole sideways.
      const down = hips.bone.position.y - ankleY;
      const drop = lateral ? hypot(down, lateral) : down;
      const bend = acos(Math.min(1, hypot(drop, forward) / (2 * segment)));
      thigh.rotation.set(
        -atan2(forward, drop) - bend,
        0,
        lateral ? atan2(lateral, down) : 0,
        "ZXY",
      );
      shin.rotation.x = 2 * bend;
      if (lateral) {
        soleRotation.setFromEuler(angles.set(pitch, 0, 0));
        shoe.quaternion
          .copy(thigh.quaternion)
          .multiply(shin.quaternion)
          .invert()
          .multiply(soleRotation);
      } else shoe.rotation.set(pitch - thigh.rotation.x - shin.rotation.x, 0, 0);
    }
  }
  pose(0, 0, false, false);
  return {
    root,
    dress,
    train,
    suit,
    pose,
    step: (amount: number) => {
      distance += amount;
    },
  };
}
