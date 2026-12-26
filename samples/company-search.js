'use strict';

// すべて架空のデータ。法人番号も実在しない 0 始まりの値にしている。
// [会社名, 業種, 都道府県, 従業員数, 設立年, 上場しているか]
const COMPANIES = [
  ['サンプル青葉システム株式会社', '情報通信', '東京都', 1240, 1998, true],
  ['サンプル朝日台製作所株式会社', '製造', '愛知県', 3860, 1952, true],
  ['サンプル一番星物流株式会社', '運輸', '大阪府', 720, 1974, false],
  ['サンプル海風フーズ株式会社', '製造', '静岡県', 410, 1983, false],
  ['サンプル大橋建設株式会社', '建設', '福岡県', 285, 1967, false],
  ['サンプル風見デザイン合同会社', 'サービス', '東京都', 18, 2016, false],
  ['サンプル北の森商事株式会社', '卸売・小売', '北海道', 560, 1971, false],
  ['サンプルくじら精機株式会社', '製造', '長野県', 1530, 1961, true],
  ['サンプル駒鳥ソフトウェア株式会社', '情報通信', '福岡県', 95, 2011, false],
  ['サンプル桜坂ホールディングス株式会社', '卸売・小売', '東京都', 8200, 1989, true],
  ['サンプル信濃高原ファーム株式会社', '農林水産', '長野県', 64, 2004, false],
  ['サンプル鈴音メディカル株式会社', '医療・福祉', '大阪府', 1100, 1995, true],
  ['サンプル瀬戸内マリン株式会社', '運輸', '広島県', 340, 1978, false],
  ['サンプル空色エナジー株式会社', '電気・ガス', '愛知県', 2150, 1969, true],
  ['サンプル月見里不動産株式会社', '不動産', '神奈川県', 130, 1987, false],
  ['サンプル富士見クラウド株式会社', '情報通信', '東京都', 310, 2014, false],
  ['サンプル北斗土木株式会社', '建設', '北海道', 175, 1959, false],
  ['サンプルみなと介護サービス株式会社', '医療・福祉', '神奈川県', 890, 2001, false],
  ['サンプル紅葉堂株式会社', '卸売・小売', '京都府', 42, 1934, false],
  ['サンプル八雲テクノ株式会社', '製造', '広島県', 99, 1992, false],
  ['サンプル夕凪リゾート株式会社', 'サービス', '静岡県', 100, 1985, false],
  ['サンプル若竹ロジスティクス株式会社', '運輸', '愛知県', 1000, 1976, true],
].map(([name, industry, prefecture, employees, founded, listed], i) => ({
  id: String(i + 1).padStart(13, '0'),
  name, industry, prefecture, employees, founded, listed,
}));

const PAGE_SIZE = 10;
const $ = (id) => document.getElementById(id);
const form = $('search-form');
const headers = document.querySelectorAll('th[data-sort]');
const state = { sort: 'name', direction: 'ascending', page: 1, filters: {} };

// 全角・半角と大文字・小文字の違いを無視して比較する
const normalize = (text) => text.normalize('NFKC').toLowerCase().trim();

function findCompanies() {
  const { keyword = '', industry, prefecture, employees } = state.filters;
  const query = normalize(keyword);
  const [min, max] = (employees || '-').split('-');
  const sign = state.direction === 'ascending' ? 1 : -1;
  return COMPANIES
    .filter((c) => (normalize(c.name).includes(query) || c.id.includes(query))
      && (!industry || c.industry === industry)
      && (!prefecture || c.prefecture === prefecture)
      && c.employees >= Number(min || 0)
      && c.employees <= Number(max || Infinity))
    .sort((a, b) => sign * (state.sort === 'name'
      ? a.name.localeCompare(b.name, 'ja')
      : a[state.sort] - b[state.sort]));
}

function cell(tag, role, label, content, className) {
  const el = document.createElement(tag);
  el.setAttribute('role', role);
  if (label) el.dataset.label = label;
  if (className) el.className = className;
  el.append(content);
  return el;
}

function span(text, className) {
  const el = document.createElement('span');
  el.className = className;
  el.textContent = text;
  return el;
}

function createRow(company) {
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const name = cell('th', 'rowheader', '', company.name);
  name.scope = 'row';
  name.append(span(company.id, 'sub-text numeric'));
  row.append(
    name,
    cell('td', 'cell', '業種', company.industry),
    cell('td', 'cell', '都道府県', company.prefecture),
    cell('td', 'cell', '従業員数', `${company.employees.toLocaleString('ja-JP')}人`, 'numeric'),
    cell('td', 'cell', '設立', `${company.founded}年`, 'numeric'),
    cell('td', 'cell', '上場区分', span(company.listed ? '上場' : '非上場', company.listed ? 'tag tag-success' : 'tag')),
  );
  return row;
}

function render() {
  const found = findCompanies();
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages);
  const start = (state.page - 1) * PAGE_SIZE;

  $('count').textContent = `${found.length.toLocaleString('ja-JP')}件`;
  $('results').tBodies[0].replaceChildren(...found.slice(start, start + PAGE_SIZE).map(createRow));
  $('results').hidden = found.length === 0;
  $('empty').hidden = found.length > 0;
  $('pagination').hidden = pages === 1;
  $('page-status').textContent = `${state.page} / ${pages} ページ`;
  $('prev').disabled = state.page === 1;
  $('next').disabled = state.page === pages;

  $('sort').value = `${state.sort}:${state.direction}`;
  for (const th of headers) {
    const active = th.dataset.sort === state.sort;
    if (active) th.setAttribute('aria-sort', state.direction);
    else th.removeAttribute('aria-sort');
    th.querySelector('span').textContent = !active ? '↕' : state.direction === 'ascending' ? '↑' : '↓';
  }
}

function update(changes) {
  Object.assign(state, { page: 1 }, changes);
  render();
}

function movePage(offset) {
  update({ page: state.page + offset });
  $('results-title').focus();
}

for (const key of ['industry', 'prefecture']) {
  for (const value of new Set(COMPANIES.map((c) => c[key]))) $(key).add(new Option(value, value));
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  update({ filters: Object.fromEntries(new FormData(form)) });
});
form.addEventListener('reset', () => update({ filters: {} }));
$('prev').addEventListener('click', () => movePage(-1));
$('next').addEventListener('click', () => movePage(1));
$('sort').addEventListener('change', (event) => {
  const [sort, direction] = event.target.value.split(':');
  update({ sort, direction });
});
for (const th of headers) {
  th.querySelector('button').addEventListener('click', () => {
    const reverse = th.dataset.sort === state.sort && state.direction === 'ascending';
    update({ sort: th.dataset.sort, direction: reverse ? 'descending' : 'ascending' });
  });
}

render();
