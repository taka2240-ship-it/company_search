'use strict';

// 企業データと行の表示は companies.js にある
const PAGE_SIZE = 10;
const FILTERS = ['keyword', 'industry', 'prefecture', 'employees'];
// page は「さらに表示」で何ページ分まで広げたか
const DEFAULTS = { sort: 'name', direction: 'ascending', page: 1 };
const form = $('search-form');
const state = { ...DEFAULTS, filters: {} };

// 検索条件は URL に持たせる。既定値と空の条件は省く
function toParams() {
  const params = new URLSearchParams();
  for (const key of FILTERS) if (state.filters[key]) params.set(key, state.filters[key]);
  for (const key of Object.keys(DEFAULTS)) {
    if (state[key] !== DEFAULTS[key]) params.set(key, state[key]);
  }
  return params;
}

// URL の値は書き換えられるので、画面の選択肢にあるものだけ使う
function restoreFromUrl() {
  const params = new URLSearchParams(location.search);
  for (const key of FILTERS) {
    form.elements[key].value = params.get(key) ?? '';
    if (!form.elements[key].value) form.elements[key].value = '';
  }
  state.filters = readFilters();
  const order = `${params.get('sort') ?? DEFAULTS.sort}:${params.get('direction') ?? DEFAULTS.direction}`;
  if ([...$('sort').options].some((option) => option.value === order)) {
    [state.sort, state.direction] = order.split(':');
  }
  const page = Number(params.get('page'));
  if (Number.isInteger(page) && page > 0) state.page = page;
}

const readFilters = () => Object.fromEntries(new FormData(form));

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

function createMoreRow(rest) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'list-row row-action';
  button.textContent = `さらに${Math.min(rest, PAGE_SIZE)}社を表示`;
  button.addEventListener('click', () => {
    const next = state.page * PAGE_SIZE;
    update({ page: state.page + 1 });
    // ボタンは消えるので、追加した最初の行へフォーカスを移す
    $('results').children[next].querySelector('a').focus();
  });
  const item = document.createElement('li');
  item.append(button);
  return item;
}

function render() {
  const found = findCompanies();
  state.page = Math.min(state.page, Math.max(1, Math.ceil(found.length / PAGE_SIZE)));
  const shown = found.slice(0, state.page * PAGE_SIZE);
  const params = toParams();
  history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);

  $('count').textContent = `${found.length.toLocaleString('ja-JP')}社`;
  $('results').replaceChildren(...shown.map((c) => createRow(c, params)));
  if (found.length > shown.length) $('results').append(createMoreRow(found.length - shown.length));
  $('results').hidden = !found.length;
  $('empty').hidden = found.length > 0;
  $('clear').hidden = !found.length || !FILTERS.some((key) => state.filters[key]);
  $('sort').value = `${state.sort}:${state.direction}`;
}

function update(changes) {
  Object.assign(state, { page: 1 }, changes);
  render();
}

const search = () => update({ filters: readFilters() });

function clearFilters() {
  form.reset();
  search();
  $('keyword').focus();
}

for (const key of ['industry', 'prefecture']) {
  for (const value of new Set(COMPANIES.map((c) => c[key]))) $(key).add(new Option(value, value));
}

// 入力と同時に検索する。日本語の変換中は確定を待つ
form.addEventListener('input', (event) => {
  if (!event.isComposing && event.target !== $('sort')) search();
});
form.addEventListener('compositionend', search);
form.addEventListener('submit', (event) => {
  event.preventDefault();
  $('keyword').blur();
});
$('sort').addEventListener('change', (event) => {
  const [sort, direction] = event.target.value.split(':');
  update({ sort, direction });
});
$('clear').addEventListener('click', clearFilters);
$('empty-clear').addEventListener('click', clearFilters);

restoreFromUrl();
render();
