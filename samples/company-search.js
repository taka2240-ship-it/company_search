'use strict';

// 企業データと行の表示は companies.js にある
const PAGE_SIZE = 10;
const form = $('search-form');
const headers = document.querySelectorAll('th[data-sort]');
const FILTERS = ['keyword', 'industry', 'prefecture', 'employees'];
const DEFAULTS = { sort: 'name', direction: 'ascending', page: 1 };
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
  state.filters = Object.fromEntries(new FormData(form));
  const order = `${params.get('sort') ?? DEFAULTS.sort}:${params.get('direction') ?? DEFAULTS.direction}`;
  if ([...$('sort').options].some((option) => option.value === order)) {
    [state.sort, state.direction] = order.split(':');
  }
  const page = Number(params.get('page'));
  if (Number.isInteger(page) && page > 0) state.page = page;
}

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

function render() {
  const found = findCompanies();
  const pages = Math.max(1, Math.ceil(found.length / PAGE_SIZE));
  state.page = Math.min(state.page, pages);
  const start = (state.page - 1) * PAGE_SIZE;
  const params = toParams();
  history.replaceState(null, '', `${location.pathname}${params.size ? `?${params}` : ''}`);

  $('count').textContent = `${found.length.toLocaleString('ja-JP')}件`;
  $('results').tBodies[0].replaceChildren(...found.slice(start, start + PAGE_SIZE).map((c) => createRow(c, params)));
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

restoreFromUrl();
render();
