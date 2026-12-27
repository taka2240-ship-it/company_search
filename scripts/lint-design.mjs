#!/usr/bin/env node
// docs/design-system.md のルール違反を検出する。使い方: npm run lint:design
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, extname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const TOKENS = 'styles/tokens.css';
const SKIP = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'scripts', 'test']);
const CSS = new Set(['.css', '.scss']);
const MARKUP = new Set(['.html', '.vue', '.js', '.jsx', '.ts', '.tsx']);
const BREAKPOINTS = new Set([735, 1069]);

const COLOR = /(?<![\w&-])#(?:[\da-f]{8}|[\da-f]{6}|[\da-f]{3,4})(?![\w-])|\b(?:rgb|hsl|oklch|oklab|lab|lch|hwb)a?\(/i;
const NAMED = /(?<![\w-])(?:white|black|red|blue|green|gray|grey|orange|yellow|purple|pink|silver|navy)(?![\w-])/i;
const LENGTH = /(?<![\w.-])-?(?:\d+\.?\d*|\.\d+)(?:px|rem|em|pt|ms|s)\b/i;
const IGNORE = /design-lint-ignore:\s*(?!\*\/|-->)\S/;

// [文字・部品の色, 背景色, 必要なコントラスト比]
const CONTRAST = [
  ...['color-label', 'color-label-secondary', 'color-accent']
    .flatMap((fg) => ['color-bg', 'color-bg-alt', 'color-tile'].map((bg) => [fg, bg, 4.5])),
  ['color-label-feature', 'color-bg-feature', 4.5],
  ['color-label-feature-secondary', 'color-bg-feature', 4.5],
  ['color-on-button', 'color-button', 4.5],
  ['color-on-button', 'color-button-pressed', 4.5],
  ['color-field-border', 'color-bg', 3],
];

// 行番号を保ったままコメントを消す
const blank = (text) => text.replace(/[^\n]/g, ' ');
const stripComments = (css) => css.replace(/\/\*[\s\S]*?\*\//g, blank);

const DARK = /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{\s*:root\s*\{([^}]*)\}/;

// dark を指定すると、ライトの値をダークの値で上書きしたものを返す
export function parseTokens(css, { dark = false } = {}) {
  const source = stripComments(css);
  const blocks = [source.match(/:root\s*\{([^}]*)\}/)?.[1] ?? ''];
  if (dark) blocks.push(source.match(DARK)?.[1] ?? '');
  return new Map([...blocks.join('\n').matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)]
    .map((m) => [m[1], m[2].trim()]));
}

export function lintCss(source, tokens, offset = 0) {
  const issues = [];
  const css = stripComments(source);
  const lines = source.split('\n');
  const add = (index, message) => {
    const line = css.slice(0, index).split('\n').length;
    if (!IGNORE.test(lines[line - 1])) issues.push({ line: line + offset, message });
  };
  const local = new Set([...css.matchAll(/(?<![\w-])--([\w-]+)\s*:/g)].map((m) => m[1]));

  for (const m of css.matchAll(/@(?:media|container)([^{]*)\{/g)) {
    for (const n of m[1].matchAll(/([\d.]+)(px|r?em)/g)) {
      if (n[2] !== 'px' || !BREAKPOINTS.has(Number(n[1]))) {
        add(m.index, `規定外のブレークポイント ${n[0]}`);
      }
    }
  }
  for (const m of css.matchAll(/([\w-]+)\s*:\s*([^;{}]+)(?=[;}])/g)) {
    const prop = m[1];
    const value = m[2].replace(/(["'])(?:(?!\1).)*\1|url\([^)]*\)/g, blank);
    const bad = (found) => add(m.index, `${prop}: 直接の値 ${found} ではなくトークンを使う`);
    const color = value.match(COLOR) ?? value.match(NAMED);
    if (color) bad(color[0]);
    const length = value.match(LENGTH);
    if (length && !/^-?0+(\.0*)?[a-z]+$/i.test(length[0])) bad(length[0]);
    if (/^(font-weight|line-height|z-index)$/.test(prop) && /^\s*[\d.]+/.test(value)) bad(value.trim());
    for (const v of value.matchAll(/var\(\s*--([\w-]+)/g)) {
      if (!tokens.has(v[1]) && !local.has(v[1])) add(m.index, `未定義のトークン --${v[1]}`);
    }
  }
  return issues;
}

export function lintMarkup(source, tokens) {
  const issues = [];
  let text = source.replace(/<!--[\s\S]*?-->/g, blank);
  text = text.replace(/(<style[^>]*>)([\s\S]*?)(<\/style>)/gi, (all, open, css, _close, index) => {
    const offset = source.slice(0, index + open.length).split('\n').length - 1;
    issues.push(...lintCss(css, tokens, offset));
    return blank(all);
  });
  const lines = source.split('\n');
  text.split('\n').forEach((line, i) => {
    if (IGNORE.test(lines[i])) return;
    if (/(?<![\w-])style\s*=\s*["'{]|\.style\.\w+\s*=(?!=)/.test(line)) {
      issues.push({ line: i + 1, message: 'インラインスタイルではなくクラスを使う' });
    }
    // href="#add" のようなページ内リンクは色ではない
    const color = line.replace(/href\s*=\s*(["'])#.*?\1/g, '').match(COLOR);
    if (color) issues.push({ line: i + 1, message: `直接の色 ${color[0]} ではなくトークンを使う` });
  });
  return issues.sort((a, b) => a.line - b.line);
}

function parseColor(value) {
  const hex = value.match(/^#([\da-f]{6})$/i)?.[1];
  if (hex) return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16)).concat(1);
  const n = value.match(/^rgba?\(([^)]+)\)$/)?.[1].split(',').map(Number);
  if (!n) throw new Error(`色を解釈できません: ${value}`);
  return [n[0], n[1], n[2], n[3] ?? 1];
}

export function contrast(fg, bg) {
  const back = parseColor(bg);
  const front = parseColor(fg);
  const mixed = back.slice(0, 3).map((b, i) => front[i] * front[3] + b * (1 - front[3]));
  const luminance = (rgb) => rgb.slice(0, 3)
    .map((c) => c / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
  const [hi, lo] = [luminance(mixed), luminance(back)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

export function lintTokens(tokens, prefix = '') {
  const issues = [];
  const add = (message) => issues.push({ line: 1, message: prefix + message });
  for (const [name, value] of tokens) {
    if (/^space-/.test(name) && !(parseFloat(value) % 4 === 0 && value.endsWith('px'))) {
      add(`--${name}: ${value} は 4px の倍数ではない`);
    }
  }
  for (const [fg, bg, min] of CONTRAST) {
    if (!tokens.has(fg) || !tokens.has(bg)) {
      add(`コントラスト検査に必要な --${fg} または --${bg} がない`);
      continue;
    }
    const ratio = contrast(tokens.get(fg), tokens.get(bg));
    if (ratio < min) add(`--${fg} と --${bg} のコントラスト比 ${ratio.toFixed(2)} が ${min} 未満`);
  }
  return issues;
}

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (CSS.has(extname(path)) || MARKUP.has(extname(path))) yield path;
  }
}

function main() {
  const tokenSource = readFileSync(join(ROOT, TOKENS), 'utf8');
  const tokens = parseTokens(tokenSource);
  let files = 0;
  let count = 0;
  for (const path of walk(ROOT)) {
    const name = relative(ROOT, path).replaceAll('\\', '/');
    const source = readFileSync(path, 'utf8');
    const issues = name === TOKENS
      ? [...lintTokens(tokens), ...lintTokens(parseTokens(tokenSource, { dark: true }), 'ダーク: ')]
      : CSS.has(extname(path)) ? lintCss(source, tokens) : lintMarkup(source, tokens);
    files += 1;
    count += issues.length;
    for (const issue of issues) console.error(`${name}:${issue.line} ${issue.message}`);
  }
  console.log(`${files} ファイルを検査、違反 ${count} 件`);
  process.exitCode = count ? 1 : 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
