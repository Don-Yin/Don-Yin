// Fetch the shields.io badges and give them one shared size: every label part as wide as the widest label,
// every value part as wide as the widest value, so the badges line up whatever their text or counts.
import { writeFile } from "node:fs/promises";

const user = process.env.GITHUB_REPOSITORY_OWNER || "Don-Yin";
const search = q => encodeURIComponent(`author:${user} is:pr is:public${q}`);
const linkedin = "data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI+PHBhdGggZmlsbD0id2hpdGUiIGQ9Ik0yMC40NDcgMjAuNDUyaC0zLjU1NHYtNS41NjljMC0xLjMyOC0uMDI3LTMuMDM3LTEuODUyLTMuMDM3LTEuODUzIDAtMi4xMzYgMS40NDUtMi4xMzYgMi45Mzl2NS42NjdIOS4zNTFWOWgzLjQxNHYxLjU2MWguMDQ2Yy40NzctLjkgMS42MzctMS44NSAzLjM3LTEuODUgMy42MDEgMCA0LjI2NyAyLjM3IDQuMjY3IDUuNDU1djYuMjg2ek01LjMzNyA3LjQzM2MtMS4xNDQgMC0yLjA2My0uOTI2LTIuMDYzLTIuMDY1IDAtMS4xMzguOTItMi4wNjMgMi4wNjMtMi4wNjMgMS4xNCAwIDIuMDY0LjkyNSAyLjA2NCAyLjA2MyAwIDEuMTM5LS45MjUgMi4wNjUtMi4wNjQgMi4wNjV6bTEuNzgyIDEzLjAxOUgzLjU1NVY5aDMuNTY0djExLjQ1MnpNMjIuMjI1IDBIMS43NzFDLjc5MiAwIDAgLjc3NCAwIDEuNzI5djIwLjU0MkMwIDIzLjIyNy43OTIgMjQgMS43NzEgMjRoMjAuNDUxQzIzLjIgMjQgMjQgMjMuMjI3IDI0IDIyLjI3MVYxLjcyOUMyNCAuNzc0IDIzLjIgMCAyMi4yMjIgMGguMDAzeiIvPjwvc3ZnPg==";
const badges = {
  scholar: "https://img.shields.io/badge/Google%20Scholar-Don%20Yin-4285F4?style=for-the-badge&logo=googlescholar&logoColor=white",
  linkedin: `https://img.shields.io/badge/LinkedIn-don--yin-0A66C2?style=for-the-badge&logo=${encodeURIComponent(linkedin)}`,
  opened: `https://img.shields.io/github/issues-search?query=${search("")}&label=PRs%20opened&color=2f80ed&style=for-the-badge&logo=github`,
  merged: `https://img.shields.io/github/issues-search?query=${search(" is:merged")}&label=PRs%20merged&color=8957e5&style=for-the-badge&logo=git-merge`,
};

const svgs = Object.fromEntries(await Promise.all(Object.entries(badges).map(async ([name, url]) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${name}: shields.io answered ${response.status}`);
  return [name, await response.text()];
})));

// shields draws a label rect, then a value rect at x = label width; the texts are centred at 10x scale
const parts = svg => {
  const [label, value] = [...svg.matchAll(/<rect (?:x="[\d.]+" )?width="([\d.]+)"/g)].map(m => Number(m[1]));
  if (!label || !value) throw new Error("unexpected shields.io badge layout");
  return { label, value };
};
const label = Math.max(...Object.values(svgs).map(s => parts(s).label));
const value = Math.max(...Object.values(svgs).map(s => parts(s).value));
const width = label + value;

for (const [name, svg] of Object.entries(svgs)) {
  const own = parts(svg), shift = (label - own.label) / 2;
  let i = 0;
  const out = svg
    .replace(/width="[\d.]+" height="28"/, `width="${width}" height="28"`)
    .replace(/<rect (x="[\d.]+" )?width="[\d.]+"/g, () => i++ ? `<rect x="${label}" width="${value}"` : `<rect width="${label}"`)
    .replace(/<image x="([\d.]+)"/, (_, x) => `<image x="${Number(x) + shift}"`)
    .replace(/<text transform="scale\(\.1\)" x="([\d.]+)"([^>]*?)( font-weight="bold")?>/g, (m, x, rest, bold) =>
      bold ? `<text transform="scale(.1)" x="${(label + value / 2) * 10}"${rest}${bold}>` : `<text transform="scale(.1)" x="${Number(x) + shift * 10}"${rest}>`);
  await writeFile(`metrics/badge-${name}.svg`, out);
}
console.log(`badges: ${width} x 28 (label ${label}, value ${value})`);
