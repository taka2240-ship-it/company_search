'use strict';

// 企業データと行の表示は companies.js にある
const RELATED_LIMIT = 5;

// 12000（万円）→ 1億2,000万円
function formatCapital(value) {
  const oku = Math.floor(value / 10000);
  const man = value % 10000;
  return `${oku ? `${oku.toLocaleString('ja-JP')}億` : ''}${man ? `${man.toLocaleString('ja-JP')}万` : ''}円`;
}

function createItem(label, content, className) {
  const item = document.createElement('div');
  item.className = className;
  const term = document.createElement('dt');
  term.textContent = label;
  const value = document.createElement('dd');
  value.append(content);
  item.append(term, value);
  return item;
}

function renderProfile(company) {
  document.title = `${company.name} | 企業詳細（サンプル）`;
  $('name').textContent = company.name;
  $('listed').replaceWith(listedTag(company));
  const half = 'col-md-12';
  $('profile-list').append(
    createItem('法人番号', span(company.id, 'numeric'), half),
    createItem('業種', company.industry, half),
    createItem('都道府県', company.prefecture, half),
    createItem('設立', `${company.founded}年`, half),
    createItem('従業員数', formatEmployees(company), half),
    createItem('資本金', formatCapital(company.capital), half),
    createItem('事業内容', company.description, 'item-wide'),
  );
  $('profile').hidden = false;
}

function renderRelated(company, params) {
  const others = COMPANIES.filter((c) => c.industry === company.industry && c !== company);
  if (!others.length) return;
  $('related-table').tBodies[0].append(...others.slice(0, RELATED_LIMIT).map((c) => createRow(c, params)));
  $('related-all').textContent = `${company.industry}の企業をすべて見る`;
  $('related-all').href = `company-search.html?${new URLSearchParams({ industry: company.industry })}`;
  $('related').hidden = false;
}

const params = new URLSearchParams(location.search);
const company = COMPANIES.find((c) => c.id === params.get('id'));
params.delete('id');
if (params.size) $('back').href = `company-search.html?${params}`;

if (company) {
  renderProfile(company);
  renderRelated(company, params);
} else {
  $('not-found').hidden = false;
}
