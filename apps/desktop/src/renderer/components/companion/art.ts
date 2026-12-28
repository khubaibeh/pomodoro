import type { Pet } from "@pomodoro/core/model";
import { roster } from "@pomodoro/core/companion";
import { poseNames, type Pose } from "./characters.ts";

let clipCount = 0;

const path = (d: string, fill: string, line = "none", w = 2.3): string =>
  `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`;
const oval = (
  x: number,
  y: number,
  a: number,
  b: number,
  fill: string,
  c = "none",
  w = 2,
): string =>
  `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" stroke="${c}" stroke-width="${w}"/>`;
const group = (cls: string, art: string): string => `<g class="${cls}">${art}</g>`;
const place = (tr: string, art: string): string => `<g transform="${tr}">${art}</g>`;

export const companionArt = (name: Pet, action: Pose): string => {
  clipCount += 1;
  const clip = `companion-clip-${clipCount}`;
  const cat = name === "pip";
  const frog = name === "moss";
  const bunny = name === "luma";
  const wave = action === "wave";
  const work = action === "focus";
  const sleep = action === "paused";
  const tea = action === "break";
  const cheer = action === "complete";
  const [fur, shade, ink, coat, fold] = cat
    ? ["#f6a85d", "#df8041", "#57382d", "#45918d", "#296364"]
    : frog
      ? ["#9cc989", "#73ab76", "#354c40", "#edb959", "#c1813c"]
      : ["#cbb6e2", "#ac91cc", "#4f3c60", "#e5807d", "#ba5267"];
  const milk = "#fff1d4";
  const toast = "#edd4af";
  const pink = "#f28c82";
  const dark = "#392b32";
  const draw = (d: string, fill = fur, w = 2.3): string => path(d, fill, ink, w);
  const line = (d: string, c = ink, w = 2): string => path(d, "none", c, w);
  const eye = (x: number, y: number): string => {
    const iris = frog
      ? oval(0, 0, 4.2, 5.5, dark) + oval(-1.2, -2, 1.5, 1.6, milk)
      : bunny
        ? oval(0, 0, 5, 6.4, dark) + oval(-1.4, -2.5, 1.9, 2, milk) + oval(1.6, 2.4, 0.9, 0.9, milk)
        : oval(0, 0, 4, 5, dark) + oval(-1, -2, 1.4, 1.4, milk);
    return place(
      `translate(${x} ${y})`,
      group("gaze", group("blink", iris) + group("lid", line("M-5 0Q0 4 5 0", dark, 2.3))),
    );
  };
  const blush = (x: number, y: number): string =>
    place(
      `translate(${x} ${y})`,
      oval(0, 0, 6.3, 3.3, "#ef827480") + line("M-3 1l1.4-2M0 1l1.4-2M3 1l1.4-2", "#c35c51", 0.96),
    );
  const whiskers = line("M43 85L29 82M44 90L31 94M115 85L129 81M114 90L128 93", ink, 1.65);
  const stripes = path(
    "M61 46L68 44Q75 60 70 60Q67 60 61 46M75 43L84 43Q85 62 80 63Q76 63 75 43M90 43L99 45Q95 59 91 59Q87 58 90 43M37 71Q51 73 50 76Q49 79 36 78M37 81Q48 80 49 83Q49 86 39 87M120 69Q110 72 111 75Q112 77 122 75",
    "#bb5f35",
  );
  const muzzle = path(
    "M48 97Q50 88 65 87C74 86 76 77 84 78C95 78 94 86 106 87Q116 88 116 94Q108 108 81 108Q57 108 48 97",
    milk,
  );
  const mouth = frog
    ? line("M70 83Q82 92 95 82", dark, 2.2)
    : path("M80 84Q84 82 88 84Q87 88 84 88Q81 88 80 84", bunny ? "#a85359" : dark) +
      line("M84 87Q81 93 77 89M84 87Q87 93 91 89", dark, 1.8);
  const smile = frog
    ? line("M69 81Q82 91 96 79", dark, 2.5)
    : bunny
      ? path("M81 85q3 -3 6 0l-3 3Z", "#aa5261") + line("M81 90q3 2 6 0", dark, 1.4)
      : mouth;
  const grin =
    path("M77 84Q85 87 93 84Q91 95 85 95Q79 95 77 84", dark) +
    path("M81 92Q85 88 89 92Q85 96 81 92", pink);
  const rabbitEar = (side: number): string =>
    side < 0
      ? place(
          "translate(58 57)",
          group(
            "ear",
            draw("M11 -3C4 -49 -35 -50 -44 -13C-49 10 -29 17 -23 -1Q-15 -22 -7 4Z") +
              path("M-39 -10Q-29 -34 -12 -24Q-23 -24 -30 -4Q-37 5 -39 -10", "#ed998f") +
              line("M-34 -24q6 -7 14 -8", "#f7e8f7", 2),
          ),
        )
      : place(
          "translate(101 57) rotate(10)",
          group(
            "ear",
            draw("M-8 3C-14 -15 -16 -45 -4 -47C9 -51 13 -26 9 -2Z") +
              path("M-3 -5C-9 -17 -10 -40 -4 -40C3 -41 6 -20 3 -7Z", "#ed998f") +
              line("M-9 -30q0 -9 4 -12", "#f7e8f7", 2),
          ),
        );
  const catHead =
    "M39 65Q36 52 38 36Q39 29 46 32L64 43Q71 42 76 42L74 38Q80 37 85 42L91 39L90 43L99 44Q116 28 120 32Q125 35 121 65Q126 74 122 83L125 87L120 89Q120 106 90 108C68 111 44 106 38 94L34 90L38 88L34 85Q32 75 39 65Z";
  const rabbitHead =
    "M36 81Q38 52 64 46L62 42Q68 41 73 44L78 39L82 43C105 42 122 56 124 80Q128 109 81 109Q32 110 36 81Z";
  const frogHead =
    "M42 66C37 41 48 32 60 35Q70 37 73 48Q81 46 89 48C96 26 126 30 119 65C130 82 120 99 101 102Q81 106 61 102C41 99 31 83 42 66Z";
  const headShape = cat ? catHead : frog ? frogHead : rabbitHead;
  const face = group(
    "head",
    (bunny ? rabbitEar(-1) + rabbitEar(1) : "") +
      draw(headShape) +
      `<g clip-path="url(#${clip})">` +
      path("M37 78Q43 102 78 102Q110 104 121 88C115 114 38 116 37 78", shade) +
      (cat
        ? stripes +
          path("M43 57L43 38L58 47Q48 51 43 57M106 47L116 38L117 58Z", "#ed8474") +
          line("M44 66l3-5m3-2 2-2", milk, 2)
        : bunny
          ? line("M45 69q3-8 9-12", "#fff3ef", 2.6) + path("M75 44Q79 54 84 52L88 44", "#efe1fa")
          : path("M44 92Q54 80 70 87Q83 92 98 86Q112 81 119 92Q108 106 82 106Q54 106 44 92", milk) +
            line("M47 52q1 -10 9 -11", milk, 2.3) +
            oval(46, 68, 2.3, 2, shade) +
            oval(51, 72, 1.5, 1.5, shade) +
            oval(115, 73, 2, 1.6, shade)) +
      (frog
        ? eye(57, 53) + eye(104, 53) + oval(78, 77, 1.25, 1.45, ink) + oval(87, 77, 1.25, 1.45, ink)
        : muzzle + eye(64, 75) + eye(103, 75) + line("M61 65l4-1m35 0 4 1", ink, 1.35)) +
      blush(52, frog ? 80 : 85) +
      blush(113, frog ? 80 : 85) +
      group("smile", smile) +
      (!frog && (cheer || (wave && cat)) ? group("grin", grin) : "") +
      "</g>" +
      (cat ? whiskers : "") +
      path(headShape, "none", ink, 2.3),
  );
  const tail = cat
    ? group(
        "tail",
        draw("M59 122Q32 140 32 108C32 96 16 96 16 110Q17 150 62 137Z") +
          group("tip", path("M18 114C14 99 34 96 31 113Z", milk)) +
          group("bands", line("M21 124l11-4M30 134l6-8", "#b75a34", 4)),
      )
    : bunny
      ? oval(49, 126, 12, 12, milk, ink)
      : "";
  const foot = (side: number): string =>
    frog
      ? group(
          "foot",
          place(
            `translate(80 135) scale(${side} 1)`,
            draw("M10 -4Q12 -14 21 -13Q28 -11 25 -3L34 2Q37 7 30 7L13 7Q8 6 10 -4Z") +
              line("M21 2l2 4m3 -4 3 4", ink, 1.6),
          ),
        )
      : group(
          "foot",
          place(
            `translate(${side === 1 ? 100 : 61} 135) rotate(${side * 9})`,
            draw("M-12 3C-16 -9 9 -14 12 -1Q15 7 2 7Q-10 8 -12 3Z", milk) +
              line("M-4 6l1-3M3 6l1-3", toast, 1.9),
          ),
        );
  const body =
    tail +
    group(
      "torso",
      frog
        ? draw("M63 94Q50 107 57 131Q60 141 81 140Q105 142 105 125Q110 102 98 94Z") +
            oval(81, 121, 15, 17, milk) +
            draw("M62 105L57 119L65 117L69 122L73 106Z", coat) +
            draw("M54 97Q80 103 107 96L105 105Q82 113 55 105Z", coat)
        : draw("M60 95Q39 118 57 136Q79 146 106 135Q120 117 101 94Z") +
            oval(82, 123, 17, 15, milk) +
            draw("M65 105L55 123L65 121L68 126L76 106Z", coat) +
            line("M59 118l10 2", fold, 2) +
            draw("M49 100Q82 107 110 98L111 111Q79 123 49 111Z", coat) +
            line("M60 112Q74 117 96 113", fold, 2),
    ) +
    foot(-1) +
    foot(1);
  const arm = (side: number): string => {
    const raised = cat && (cheer || (wave && side === -1));
    const pads = raised
      ? draw(
          "M-6 3Q-12 -2 -8 -6Q-6 -9 -3 -7Q0 -13 4 -8Q11 -8 9 -1Q9 7 1 8Q-5 8 -6 3Z",
          frog ? fur : milk,
        ) +
        oval(0, 2, 3.6, 2.8, pink) +
        oval(-5, -3, 1.5, 1.6, pink) +
        oval(0, -5, 1.5, 1.6, pink) +
        oval(5, -3, 1.5, 1.6, pink)
      : "";
    const paw =
      draw("M-8 1Q-9 -7 0 -8Q9 -8 9 0Q10 7 0 8Q-7 8 -8 1Z", frog ? fur : milk) +
      line("M-3 7v-3M2 7V4", ink, 1.15);
    return group(
      "arm",
      group("sleeve", line("M0 0", ink, frog ? 13 : 16) + line("M0 0", fur, frog ? 8.5 : 11.5)) +
        group("hand", group("knuckles", paw) + (raised ? group("pads", pads) : "")),
    );
  };
  const book =
    draw("M45 104Q66 100 81 109Q102 99 118 104L115 135Q98 131 81 139Q66 132 48 135Z", "#90583c") +
    draw("M46 101Q63 97 81 106Q99 96 117 101L114 127Q97 124 81 133Q67 125 49 129Z", milk) +
    line("M81 107V132", toast) +
    draw("M44 106Q63 103 81 111Q102 102 119 106L116 136Q96 133 81 140Q66 134 47 136Z", "#507b72") +
    line("M81 112v26M90 116l18 -3m-17 8 11 -2", "#f4d495", 2);
  const pad =
    draw("M57 126L108 123L119 139L48 142Z", milk) +
    line("M65 131l17 -1m-13 6 13 -1", "#bf9791", 1.6) +
    group(
      "ink",
      line(
        "M84 130q1 -3 2 0t2 0t2 0t2 0t2 0t2 0t2 0M84 135q1 -3 2 0t2 0t2 0t2 0t2 0t2 0t2 0",
        "#906b78",
        1.4,
      ),
    );
  const pencil = group(
    "pencil",
    draw("M0 0L-1 -10L18 -40L26 -35L7 -5Z", "#f6ba55") +
      path("M0 0L-1 -10L7 -5Z", milk) +
      line("M0 0l1 -3", dark, 2.5) +
      draw("M16 -37l4 -6q3 -3 8 4l-4 7Z", pink, 1.6),
  );
  const laptop =
    draw("M51 137H122L119 142H59Q54 142 51 137Z", "#616580") +
    draw("M63 114Q62 111 66 111H119Q123 111 122 115L117 138H68Z", "#8a94af") +
    line("M68 114H118", "#c8cce0", 1.6) +
    path("M88 122Q90 119 93 123Q96 119 99 122Q102 125 93 131Q85 126 88 122", milk);
  const cup = frog
    ? draw("M61 109Q63 133 84 133Q105 133 107 109Z", "#719b90") +
      oval(84, 109, 23, 5, milk, ink) +
      oval(84, 110, 19, 3, "#96683d") +
      line("M70 122Q84 128 98 122", milk, 2)
    : line("M101 111C121 106 119 128 101 126", ink, 8) +
      line("M101 111C121 106 119 128 101 126", coat, 4) +
      draw("M65 109Q84 111 103 109L101 127Q99 135 85 135Q70 135 69 127Z", coat) +
      oval(84, 109, 19, 4.5, milk, ink) +
      oval(84, 110, 15, 2.6, "#824e34") +
      line("M74 129Q85 134 98 128", fold, 2) +
      group("steam", line("M82 105Q86 102 82 98M89 105Q93 101 90 99", "#fff9ef", 2));
  const spark = (x: number, y: number, r: number): string =>
    place(
      `translate(${x} ${y}) scale(${r})`,
      draw("M0 -11Q2 -2 9 0Q2 2 0 11Q-2 2 -9 0Q-2 -2 0 -11", "#ffd364", 1.7),
    );
  const decor =
    cheer && bunny
      ? group("spark", draw("M137 67C116 54 130 42 137 52C147 40 158 56 137 67Z", pink, 1.8))
      : sleep
        ? group("dream", line("M119 42l10 -2-8 12 11-2M131 28l7-2-5 9 7-2", ink, 2.6))
        : cheer
          ? group("spark", spark(25, 56, 1) + spark(131, 39, 0.85) + spark(142, 65, 0.54))
          : "";
  const prop = tea
    ? group("prop", group("cup", cup))
    : work
      ? group("prop", frog ? group("book", book) : bunny ? pad + pencil : laptop)
      : "";
  return `<svg viewBox="0 0 160 160" data-kind="${name}" data-state="${action}" stroke-linecap="round" stroke-linejoin="round" role="img" aria-label="${roster.find((entry) => entry.id === name)?.name ?? name} · ${poseNames[action]}" style="display:block;width:100%;height:100%;overflow:visible"><defs><clipPath id="${clip}"><path d="${headShape}"/></clipPath></defs>${group("shadow", oval(78, 141, 49, 6, "#6247471c"))}${group("figure", body + face + arm(-1) + arm(1) + prop + decor)}</svg>`;
};
