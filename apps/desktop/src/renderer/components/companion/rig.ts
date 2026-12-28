import type { Pet } from "@pomodoro/core/model";
import { personalities, tempos, type Pose } from "./characters.ts";

const tau = Math.PI * 2;
const sin = Math.sin;
const limit = (n: number): number => Math.max(0, Math.min(1, n));

const ease = (t: number, a: number, b: number): number => {
  const u = limit((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};

const hold = (t: number, a: number, b: number, c: number, d: number): number =>
  ease(t, a, b) - ease(t, c, d);
const pulse = (t: number, center: number, radius: number): number =>
  1 - ease(Math.abs(t - center), 0, radius);
const blend = (a: number, b: number, w: number): number => a + (b - a) * w;

const move = (
  el: SVGElement | undefined,
  x: number,
  y: number,
  angle = 0,
  cx = 0,
  cy = 0,
): void => {
  el?.setAttribute("transform", `translate(${x} ${y}) rotate(${angle} ${cx} ${cy})`);
};

const scaleAt = (x: number, y: number, w: number, h: number): string =>
  `translate(${x} ${y}) scale(${w} ${h}) translate(${-x} ${-y})`;

const contact = (x: number, y: number, angle: number, dx: number, dy: number): [number, number] => {
  const a = (angle * Math.PI) / 180;
  return [x + dx * Math.cos(a) - dy * sin(a), y + dx * sin(a) + dy * Math.cos(a)];
};

const limb = (
  x: number,
  y: number,
  px: number,
  py: number,
  side: number,
  span: number,
  bend: number,
): string => {
  const dx = px - x;
  const dy = py - y;
  const flat = Math.hypot(dx, dy);
  const reach = Math.min(span - 0.02, Math.hypot(flat, span * 0.52));
  const dz = Math.sqrt(Math.max(0, reach * reach - flat * flat));
  const ox = side * Math.cos(bend);
  const oy = sin(bend);
  const dot = (dx * ox + dy * oy) / (reach * reach);
  const nx = ox - dx * dot;
  const ny = oy - dy * dot;
  const nz = -dz * dot;
  const radius = Math.sqrt(span * span - reach * reach) * 0.5;
  const ratio = radius / Math.max(0.001, Math.hypot(nx, ny, nz));
  const ex = x + dx * 0.5 + nx * ratio;
  const ey = y + dy * 0.5 + ny * ratio;
  return `M${x} ${y} L${blend(x, ex, 0.64)} ${blend(y, ey, 0.64)} Q${ex} ${ey} ${blend(px, ex, 0.64)} ${blend(py, ey, 0.64)} L${px} ${py}`;
};

const setOpacity = (el: SVGElement | undefined, value: number): void => {
  if (el) el.style.opacity = String(value);
};

type Arm = {
  readonly hand: SVGGElement;
  readonly strokes: NodeListOf<SVGPathElement>;
  readonly side: number;
};

export type Model = {
  readonly length: number;
  readonly delay: number;
  readonly pose: Pose;
  readonly kind: Pet;
  draw: (u: number, weight: number, breathing: number, bridge: Pose) => void;
};

const presses: readonly [ReadonlyArray<number>, ReadonlyArray<number>] = [
  [0.06, 0.128, 0.208, 0.36, 0.424, 0.71, 0.785, 0.898],
  [0.035, 0.099, 0.178, 0.31, 0.39, 0.488, 0.665, 0.746, 0.854],
];

export const rig = (svg: SVGSVGElement, kind: Pet, pose: Pose): Model => {
  const parts = new Map<string, Array<SVGGElement>>();
  for (const node of svg.querySelectorAll<SVGGElement>("g[class]")) {
    const key = node.getAttribute("class") ?? "";
    const list = parts.get(key);
    if (list) list.push(node);
    else parts.set(key, [node]);
  }
  const all = (key: string): Array<SVGGElement> => parts.get(key) ?? [];
  const one = (key: string): SVGGElement | undefined => parts.get(key)?.[0];
  const figure = one("figure");
  const arms: Array<Arm> = all("arm").flatMap((arm, i) => {
    const hand = arm.querySelector<SVGGElement>(".hand");
    if (!hand) return [];
    if (one("cup") || one("book") || one("pencil")) figure?.append(hand);
    return [
      { hand, strokes: arm.querySelectorAll<SVGPathElement>(".sleeve path"), side: i ? 1 : -1 },
    ];
  });
  const tail = one("tail")?.querySelector<SVGPathElement>("path") ?? undefined;
  const ink = one("ink")?.querySelector<SVGPathElement>("path") ?? undefined;
  ink?.setAttribute("pathLength", "2");
  const cat = kind === "pip";
  const frog = kind === "moss";
  const rabbit = kind === "luma";
  const { rate, delay } = personalities[kind];
  const length = tempos[pose] / rate;
  const clap = frog && pose === "complete";
  const hop = !frog && pose === "complete";
  const tea = pose === "break";
  const sleep = pose === "paused";
  const work = pose === "focus";
  const wave = pose === "wave";
  const gazes = all("gaze");
  const blinks = all("blink");
  const lids = all("lid");
  const ears = all("ear");
  const feet = all("foot");
  const hasPads = parts.has("pads");

  const draw = (u: number, weight: number, breathing: number, bridge: Pose): void => {
    const between = 1 - ease(weight, 0, 0.77);
    const lowering = bridge === "paused" || bridge === "focus";
    const ready = bridge === "complete" || bridge === "wave";
    const settleY = lowering ? 3 : ready ? -1.7 : 1.1;
    const settleRoll =
      bridge === "paused"
        ? rabbit
          ? 5
          : -5
        : bridge === "focus"
          ? 3
          : bridge === "break"
            ? -3
            : 0;
    const chest = ease(weight, 0, 0.84);
    const neck = ease(weight, 0.04, 0.9);
    const hands = ease(weight, 0.07, 0.95);
    const carry = ease(weight, 0.46, 0.98);
    const propDrop = work && cat ? 17 : work && rabbit ? 7 : 8;
    const drop = propDrop * (1 - carry);
    const prop = one("prop");
    if (prop) {
      move(prop, 0, drop);
      setOpacity(prop, ease(weight, 0.44, 0.68));
    }
    const t = u * tau;
    const beat = clap
      ? [0.21, 0.48, 0.75].reduce(
          (v, p) => v + hold(u, p - 0.105, p - 0.008, p + 0.012, p + 0.138),
          0,
        )
      : 0;
    const inhale = breathing * tau;
    const breath = sin(inhale - 0.26 * sin(inhale));
    const follow = sin(inhale - 0.39 - 0.26 * sin(inhale - 0.39));
    const sip =
      carry *
      (!tea
        ? 0
        : frog
          ? hold(u, 0.08, 0.32, 0.65, 0.89)
          : rabbit
            ? hold(u, 0.24, 0.41, 0.57, 0.77)
            : hold(u, 0.17, 0.355, 0.59, 0.79));
    const swallow = tea
      ? cat
        ? pulse(u, 0.41, 0.045) + pulse(u, 0.54, 0.045)
        : pulse(u, 0.49, 0.06)
      : 0;
    const greet = !wave
      ? 0
      : rabbit
        ? hold(u, 0.27, 0.44, 0.7, 0.84)
        : hold(u, 0.045, 0.24, 0.7, 0.91);
    const sway = (v: number): number =>
      frog ? 0 : rabbit ? 0.75 * sin((v - 0.4) * tau * 5) : sin((v - 0.22) * tau * 4.3);
    const swing = greet * sway(u);
    const bow = wave && frog ? hold(u, 0.07, 0.32, 0.49, 0.86) : 0;
    const shy = wave && rabbit ? hold(u, 0.04, 0.17, 0.25, 0.43) : 0;
    const glance = work ? hold(u, 0.46, 0.53, 0.58, 0.65) : 0;
    const listen =
      pose !== "idle"
        ? 0
        : cat
          ? hold(u, 0.15, 0.23, 0.41, 0.54) - 0.73 * hold(u, 0.56, 0.64, 0.72, 0.84)
          : frog
            ? 0.36 * hold(u, 0.24, 0.47, 0.6, 0.82)
            : hold(u, 0.34, 0.44, 0.61, 0.73);
    const crouch = hop ? hold(u, 0.04, 0.134, 0.14, 0.2) : 0;
    const flight = limit((u - 0.2) / 0.128);
    const arc = hop ? 4 * flight * (1 - flight) * chest : 0;
    const land = hop ? hold(u, 0.328, 0.369, 0.377, 0.465) : 0;
    const rebound = hop ? pulse(u, 0.484, 0.062) : 0;
    const push = hop ? hold(u, 0.141, 0.211, 0.305, 0.393) : 0;
    const sink = (4.8 * crouch + 5.2 * land - 1.1 * rebound - 2.4 * push) * chest;
    const bounce = -(rabbit ? 11 : 14) * arc;
    const tension =
      wave && cat
        ? greet
        : clap
          ? beat * 0.5
          : tea
            ? sip * 0.7
            : work && rabbit
              ? hold(u, 0.03, 0.12, 0.88, 0.97)
              : 0;
    const lift =
      sink -
      (1.05 + (sleep ? 0.65 : 0) * chest) * breath +
      (2.8 * bow + 1.2 * shy - 1.5 * beat - 0.9 * tension) * chest +
      settleY * between * 0.55;
    const shift =
      (cat ? 3.2 : 1.4) * greet + (cat ? 3 : 1.3) * listen + 0.9 * glance + 1.1 * arc - 2 * shy;
    const tilt = shift * chest;
    const twist =
      chest * (wave && cat ? 4 * greet : work && rabbit ? 2.3 * tension : hop ? 2 * arc : 0);
    const spread = 1 + sink * 0.007 + 0.009 * breath;
    const height = 1 - lift / 34;
    move(figure, 0, bounce);
    const second = hold(u, 0.53, 0.58, 0.89, 0.94);
    const writing = hold(u, 0.04, 0.09, 0.41, 0.46) + second;
    const stroke =
      -sin(Math.PI * 7 * (ease(u, 0.09, 0.41) + ease(u, 0.58, 0.89))) * (1 - 2 * second) * writing;
    const advance =
      ease(u, 0.09, 0.41) + ease(u, 0.58, 0.89) - ease(u, 0.45, 0.54) - ease(u, 0.94, 1);
    const tip = 84 + 14 * advance;
    const tipY = 130 + 5 * hold(u, 0.45, 0.53, 0.92, 0.99) + 1.4 * stroke - 4 * (1 - writing);
    if (ink) {
      const drawn = ease(u, 0.09, 0.41) + ease(u, 0.58, 0.89);
      ink.setAttribute("stroke-dasharray", `${drawn} 3`);
      setOpacity(ink, ease(u, 0.08, 0.12) - ease(u, 0.94, 1));
    }
    const pencilAngle = 13 - 8 * advance + 2 * stroke;
    move(one("pencil"), tip, tipY, pencilAngle);
    const read =
      ease(u, 0.03, 0.41) + ease(u, 0.52, 0.9) - ease(u, 0.41, 0.49) - ease(u, 0.9, 0.98);
    const bookAngle = -1.8 + 3.6 * read;
    move(one("book"), 0, -breath, bookAngle, 81, 121);
    const shadow = one("shadow");
    shadow?.setAttribute("transform", scaleAt(78, 141, 1 - 0.25 * arc, 1 - 0.26 * arc));
    setOpacity(shadow, 1 - 0.55 * arc);
    one("torso")?.setAttribute(
      "transform",
      `translate(${tilt * 0.28} 0) rotate(${twist + tilt * 1.2} 80 137) ` +
        scaleAt(80, 137, spread, height),
    );
    const headLag = hop
      ? 1.9 * pulse(u, 0.212, 0.04) - 1.6 * pulse(u, 0.332, 0.04) + 1.6 * pulse(u, 0.399, 0.04)
      : 0;
    const tuck = sleep
      ? 4 + sin(t - 0.55)
      : work
        ? 2.3 - 2 * glance + 0.45 * sin(3 * t)
        : tea
          ? 2.6 * sip + swallow
          : 0;
    const roll = sleep
      ? (frog ? -2 : rabbit ? 8 : -6) + 1.6 * sin(t - 0.72)
      : work
        ? 1.5 * sin(t) - 2 * glance
        : (frog ? 1 : 4.1) * greet + 1.1 * swing - 5 * listen + 2.3 * arc - 2 * sip - 7 * shy;
    const lean = tea
      ? 0
      : frog
        ? sleep
          ? -10
          : work
            ? -4
            : wave
              ? 4
              : 3
        : cat
          ? sleep
            ? -16
            : work
              ? 6
              : wave
                ? 9
                : hop
                  ? 8
                  : -9
          : sleep
            ? 12
            : work
              ? 8
              : wave
                ? -7
                : 5;
    const headX = tilt + (lean * 0.27 + (work && frog ? 2.5 * read : 0) + twist * 0.3) * neck;
    const headY =
      lift * 0.68 +
      (tuck + headLag + 6 * bow + 3 * shy + (sleep ? 6 : 0)) * neck +
      0.62 * (breath - follow) +
      settleY * between;
    const headAngle =
      (roll + lean * 0.8 + (work && rabbit ? 2 * advance : 0)) * neck + settleRoll * between;
    move(one("head"), headX, headY, headAngle, 80, 104);
    const onFace = (x: number, y: number): [number, number] =>
      contact(80 + headX, 104 + headY, headAngle, x - 80, y - 104);
    const close = (p: number): number =>
      hold(u, p - 0.07 / length, p - 0.012 / length, p + 0.015 / length, p + 0.108 / length);
    const blink = Math.max(
      frog ? hold(u, 0.73, 0.751, 0.764, 0.798) : close(0.137),
      cat ? close(0.837) : 0,
      rabbit ? close(0.189) : 0,
      bow,
      ease(sip, 0.93, 1),
    );
    const gaze =
      work && frog
        ? 4.6 * read - 2.3
        : work && rabbit
          ? 3 * advance - 1
          : 2 * listen + glance * 1.5 - 1.5 * shy;
    const cheerful = pose === "complete" && !cat;
    const expression = ease(weight, 0.045, 0.39);
    gazes.forEach((eye, i) => {
      const shut = sleep || cheerful;
      const wink = cat && wave && !i ? hold(u, 0.16, 0.195, 0.36, 0.406) : 0;
      const lid = 1 - expression * (1 - (shut ? 1 : Math.max(blink, wink)));
      move(
        eye,
        gaze * expression,
        (work ? (frog ? 1.8 : 4.4) - 1.8 * glance : 1.8 * sip + 2 * shy) * expression,
      );
      const lidBlink = blinks[i];
      lidBlink?.setAttribute("transform", `scale(1 ${1 - 0.94 * lid})`);
      setOpacity(lidBlink, 1 - ease(lid, 0.6, 0.97));
      const lidLine = lids[i];
      setOpacity(lidLine, ease(lid, 0.58, 0.95));
      lidLine?.setAttribute("transform", `scale(1 ${1 - (cheerful ? 3 : 0) * expression})`);
    });
    const grin = one("grin");
    if (grin) {
      setOpacity(grin, expression);
      grin.setAttribute("transform", scaleAt(84, 87, 1, 0.3 + 0.7 * expression));
      setOpacity(one("smile"), 1 - expression);
    }
    ears.forEach((ear, i) => {
      const lag = u - i * 0.018;
      const flex = hop
        ? 12 * pulse(lag, 0.215, 0.065) -
          9 * pulse(lag, 0.323, 0.049) +
          16 * pulse(lag, 0.395, 0.052) -
          6 * pulse(lag, 0.486, 0.056)
        : 0;
      const flick = 6 * pulse(lag, 0.665, 0.03) - 3 * pulse(lag, 0.704, 0.026);
      const droop = sleep ? (i ? 44 : 12) : hop && !i ? -16 : 0;
      const drag = 1.6 * sin(inhale - 0.48 - i * 0.17);
      const turn = flex + flick + greet * 4 + (i ? 10 : 15) * shy + (i ? -7 : 10) * listen + droop;
      move(ear, 0, 0, (i ? 1 : -1) * (drag + turn * ease(weight, 0.18, 1)));
    });
    if (tail) {
      const base = tilt * 0.35;
      const curl = ((sleep ? 1.2 : 4) * sin(t - 0.72) + 1.4 * sin(2 * t - 1) + 3 * listen) * hands;
      const rise = ((sleep ? 1.1 : 3) * sin(t - 0.36) - 5 * arc + 3 * land) * hands;
      const mid = curl * 0.46;
      tail.setAttribute(
        "d",
        `M${59 + base} 122Q${32 + mid} 140 ${32 + curl} ${108 + rise}C${32 + curl} ${96 + rise} ${16 + curl} ${96 + rise} ${16 + curl} ${110 + rise}Q${17 + mid} 150 ${62 + base} 137Z`,
      );
      move(one("tip"), curl, rise);
      move(one("bands"), mid, rise * 0.24, -curl * 1.6, 27, 127);
    }
    feet.forEach((foot, i) => {
      const side = i ? 1 : -1;
      const pressure = (0.06 * crouch + 0.09 * land) * chest * (1 + side * 0.12);
      const pivot = i ? 100 : 61;
      const tuckFoot = arc * (rabbit ? 5 : 3) * (i ? 1 : 0.65);
      foot.setAttribute(
        "transform",
        `translate(${side * (rabbit ? -4 : 2) * arc} ${-tuckFoot}) rotate(${side * (11 * arc + 4 * arc * sin(flight * Math.PI * 2))} ${pivot} 136) ` +
          scaleAt(pivot, 142, 1 + pressure * 0.65, 1 - pressure),
      );
    });
    const [lipX, lipY] = onFace(frog ? 82 : 84, frog ? 85 : 90);
    const cupY = (1 + 0.4 * breath) * (1 - sip) + (lipY + 2 - 109) * sip;
    const cupX = (lipX - 84) * sip;
    const cupAngle = -3 * sip - 2 * swallow;
    move(one("cup"), cupX, cupY, cupAngle, 84, 109);
    const puff = (u * 3) % 1;
    const steam = one("steam");
    if (steam) {
      move(steam, sin(puff * 5), -8 * puff);
      setOpacity(steam, sin(puff * Math.PI) * (1 - sip));
    }
    arms.forEach(({ side, hand, strokes }, i) => {
      const beats = presses[i ? 1 : 0];
      const tapAt = (v: number): number =>
        beats.reduce(
          (amount, p) => Math.max(amount, hold(v, p - 0.023, p, p + 0.006, p + 0.032)),
          0,
        );
      const typing = work && cat;
      const tap = typing ? tapAt(u) : 0;
      const prepare = typing ? tapAt(u + 0.011) : 0;
      const raise = wave && cat && !i ? greet : hop ? push : rabbit && wave ? 1 - greet : 0;
      const shoulder = contact(
        80 + tilt * 0.28,
        137,
        twist + tilt * 1.2,
        side * (frog ? 20 : 24) * spread,
        -29 * height,
      );
      const x = shoulder[0] + side * 1.4 * raise * chest;
      const jaw = onFace(80 + side * 23, frog ? 102 : 106);
      const y = Math.max(shoulder[1] + (0.9 * prepare - 2.6 * raise) * chest, jaw[1] + 2);
      let px = x - side * 4;
      let py = 122 + lift * 0.48;
      let rot = side * 7;
      let bend = 0.33;
      if (frog && !tea) {
        px = clap ? 80 + side * (25 - 17.4 * beat) : wave ? 80 + side * 8 : 80 + side * 15;
        py = clap ? 107 - 4 * beat : wave ? 116 + 5 * bow : 122 + lift * 0.6;
        if (work) [px, py] = contact(81, 121 - breath, bookAngle, side * 33, 0);
        bend = work ? 1.6 : clap ? 1.22 : 0.6;
        rot = side * (clap ? 36 + 28 * beat : 24) + bookAngle * (work ? 1 : 0);
      } else if (rabbit && work) {
        if (i) [px, py] = contact(tip, tipY, pencilAngle, 9, -16);
        else [px, py] = [64, 128];
        bend = 0.55;
        rot = i ? 22 + pencilAngle : -10;
      } else if (rabbit && !tea) {
        const hide = wave ? 1 - greet : 0;
        px = 80 + side * (hop ? 25 + 10 * arc : sleep ? 10 : 8);
        py = hop ? 94 - 9 * arc : sleep ? 116 : 108 + breath * 1.8;
        if (wave)
          [px, py] = onFace(83 + side * (18 + 9 * greet), 94 - 14 * hide + side * 2 * swing);
        bend = wave || hop ? 0.24 : 1.23;
        rot = side * (wave ? 12 : 38);
      } else if (cat && sleep) {
        px = 75 + side * 10;
        py = 128;
        bend = 0.52;
      } else if (cat && pose === "idle" && side > 0) {
        [px, py] = onFace(105, 94);
        bend = 0.32;
        rot = -35;
      } else if (tea) {
        [px, py] = contact(84 + cupX, 109 + cupY, cupAngle, side * (frog ? 19 : 17), 10);
        rot = cupAngle + side * 10;
        bend = 0.64 - 0.51 * sip;
      } else if (work) {
        px = (i ? 103 : 71) + 2 * sin(3 * t + i) + 0.7 * glance;
        py = 111.5 + 5.3 * tap + sin(2 * t + i) * 0.55;
        bend = 0.58 - 0.13 * prepare;
        rot = side * (14 - 13 * tapAt(u - 0.005));
      } else if (wave && side < 0) {
        const wrist = greet * sway(u - 0.014);
        const sweep = 0.44 * swing;
        px = x - 15 - 3 * greet + 14 * sin(sweep);
        py = y - 6 - 16 * greet + 14 * (1 - Math.cos(sweep));
        bend = 1.28 - 0.68 * greet;
        rot = -26 + 23 * greet + 23 * wrist;
      } else if (hop) {
        const reachUp = hold(u - (cat && i ? 0.04 : 0), 0.12, 0.22, 0.29, 0.47);
        px = x + side * (7 + 13 * reachUp);
        py = y + 3 - 20 * reachUp + 2 * land;
        bend = 1.34 - 0.65 * reachUp;
        rot = side * (18 + 14 * reachUp - 12 * land);
      }
      const grip = Boolean(prop) && !(work && cat);
      const reach = grip ? ease(weight, 0, 0.44) : hands;
      px = blend(
        80 +
          side * (frog ? 15 : 17) -
          side * (bridge === "paused" ? 5 : bridge === "break" ? 2 : 0),
        px,
        reach,
      );
      py =
        blend(122 - 0.6 * breath + settleY, py + (grip ? drop : 0), reach) +
        2.4 * sin(reach * Math.PI);
      rot = blend(side * 7, rot, reach);
      bend = blend(0.4, bend, reach);
      if (hasPads) {
        const open = hand.querySelector<SVGGElement>(".pads");
        if (open) {
          const turn = ease(weight, 0.31, 0.67);
          setOpacity(open, turn);
          setOpacity(hand.querySelector<SVGGElement>(".knuckles") ?? undefined, 1 - turn);
          rot += side * 12 * sin(turn * Math.PI);
        }
      }
      const span = frog ? 27 : 34;
      const extension = Math.hypot(px - x, py - y);
      const reachLimit = Math.max(0, 1 - (span - 1) / extension);
      const d = limb(
        x + (px - x) * reachLimit,
        y + (py - y) * reachLimit,
        px,
        py,
        side,
        span,
        bend,
      );
      const flex = 1 - limit(extension / span);
      const thickness = (frog ? 8 : 11) + 1.15 * flex;
      strokes.item(0)?.setAttribute("stroke-width", String(thickness + 4.5));
      strokes.item(1)?.setAttribute("stroke-width", String(thickness));
      for (const path of strokes) path.setAttribute("d", d);
      const press = chest * (0.09 * beat + 0.075 * tap + 0.04 * sip);
      hand.setAttribute(
        "transform",
        `translate(${px} ${py}) rotate(${rot}) scale(${side * (1 + press * 0.5)} ${1 - press})`,
      );
    });
    const spark = one("spark");
    if (spark) {
      const glint = clap ? beat : hold(u, 0.14, 0.24, 0.32, 0.48);
      spark.setAttribute("transform", scaleAt(80, 65, 0.87 + 0.15 * glint, 0.87 + 0.15 * glint));
      setOpacity(spark, (0.12 + 0.88 * glint) * expression);
    }
    const dream = one("dream");
    if (dream) {
      move(dream, 2 * sin(t), -10 * u);
      setOpacity(dream, sin(u * Math.PI) * expression);
    }
  };

  return { length, delay, pose, kind, draw };
};
