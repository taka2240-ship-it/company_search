import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { contrast, lintCss, lintMarkup, lintTokens, parseTokens } from '../scripts/lint-design.mjs';

const source = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
const tokens = parseTokens(source);
const darkTokens = parseTokens(source, { dark: true });
const css = (body) => lintCss(`.a { ${body} }`, tokens).length;

test('トークンを使った CSS は通る', () => {
  assert.equal(css('margin: 0 auto; padding: var(--space-16) 0; width: 100%; color: var(--color-label);'), 0);
  assert.equal(css('--gap: var(--space-16); gap: var(--gap)'), 0);
  assert.equal(css('white-space: nowrap; background: url(a#fff.png)'), 0);
});

test('直接の値と未定義のトークンを検出する', () => {
  for (const body of ['padding: 13px', 'margin: 0 -1rem', 'color: #fff', 'color: white', 'gap: .5em',
    'background: rgb(0 0 0 / 50%)', 'font-weight: 700', 'line-height: 1.5', 'z-index: 99',
    'transition: color 200ms', 'gap: var(--space-huge)']) {
    assert.equal(css(body), 1, body);
  }
});

test('規定外のブレークポイントを検出する', () => {
  assert.equal(lintCss('@media (min-width: 735px) { .a { margin: 0 } }', tokens).length, 0);
  assert.equal(lintCss('@media (min-width: 992px) { .a { margin: 0 } }', tokens).length, 1);
});

test('理由を書いた行だけ除外する', () => {
  assert.equal(lintCss('.a { width: 3px; /* design-lint-ignore: 外部部品の仕様 */ }', tokens).length, 0);
  assert.equal(lintCss('.a { width: 3px; /* design-lint-ignore: */ }', tokens).length, 1);
});

test('HTML・JS の色とインラインスタイルを検出し、行番号を返す', () => {
  assert.deepEqual(lintMarkup('<p>\n<b style="color:red">', tokens).map((i) => i.line), [2]);
  assert.deepEqual(lintMarkup('<style>\n.a { gap: 5px }\n</style>', tokens).map((i) => i.line), [2]);
  assert.equal(lintMarkup("el.style.color = x; const c = '#1677ff'", tokens).length, 2);
  assert.equal(lintMarkup('<a href="#add">&#1234;</a>', tokens).length, 0);
});

test('現在のトークンはライト・ダークとも基準を満たす', () => {
  assert.notEqual(tokens.get('color-bg'), darkTokens.get('color-bg'));
  assert.deepEqual(lintTokens(tokens), []);
  assert.deepEqual(lintTokens(darkTokens), []);
});

test('4px の倍数でない余白とコントラスト不足を検出する', () => {
  assert.equal(lintTokens(new Map(tokens).set('space-8', '10px')).length, 1);
  assert.equal(contrast('#000000', '#ffffff').toFixed(0), '21');
  // HIG の systemBlue は白背景の小さい文字には足りない
  assert.ok(contrast('#0088ff', '#ffffff') < 4.5);
  assert.ok(lintTokens(new Map(tokens).set('color-accent', '#0088ff')).length > 0);
});
