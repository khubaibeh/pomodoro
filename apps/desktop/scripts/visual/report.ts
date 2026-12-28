export interface Result {
  readonly name: string;
  readonly file: string;
  readonly percent: number;
  readonly limit: number;
  readonly reason: string | undefined;
}

export const isOver = (result: Result) => result.percent > result.limit;

export const worstFirst = (results: ReadonlyArray<Result>) =>
  results.toSorted((left, right) => right.percent - left.percent);

const escape = (text: string) =>
  text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

const figure = (label: string, src: string) =>
  `<figure><figcaption>${label}</figcaption><img src="${src}" alt="${label}"></figure>`;

const card = (
  result: Result,
) => `<section id="${result.file}" class="${isOver(result) ? "over" : "ok"}">
<h2>${escape(result.name)} <span>${result.percent.toFixed(2)}% of ${result.limit}%${result.reason ? ` · ${escape(result.reason)}` : ""}</span></h2>
<div class="row">${figure("Design", `${result.file}-design.png`)}${figure("App", `${result.file}-app.png`)}${figure("Diff", `${result.file}-diff.png`)}</div>
</section>`;

const line = (result: Result) =>
  `<tr class="${isOver(result) ? "over" : "ok"}"><td><a href="#${result.file}">${escape(result.name)}</a></td><td>${result.percent.toFixed(2)}%</td><td>${result.limit}%</td><td>${escape(result.reason ?? "")}</td></tr>`;

export const renderReport = (results: ReadonlyArray<Result>) => {
  const sorted = worstFirst(results);
  const over = sorted.filter(isOver).length;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Visual check</title>
<style>
body{font:14px/1.5 system-ui,sans-serif;margin:24px;background:#f6f6f4;color:#222}
table{border-collapse:collapse;margin-bottom:32px}
td,th{padding:4px 12px;text-align:left;border-bottom:1px solid #ddd}
tr.over td,section.over h2{color:#c0143c}
section{margin:0 0 40px}
h2{font-size:16px;margin:0 0 8px}
h2 span{font-weight:400;color:#666}
.row{display:flex;gap:12px;align-items:flex-start;overflow-x:auto}
figure{margin:0}
figcaption{font-size:12px;color:#666}
img{display:block;border:1px solid #ccc;max-width:560px;height:auto}
</style>
</head>
<body>
<h1>Visual check: ${sorted.length} pairs, ${over} over the limit</h1>
<table><thead><tr><th>Pair</th><th>Diff</th><th>Limit</th><th>Reason</th></tr></thead><tbody>
${sorted.map(line).join("\n")}
</tbody></table>
${sorted.map(card).join("\n")}
</body>
</html>
`;
};
