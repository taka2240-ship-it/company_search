'use strict';

// 企業データと行の表示は companies.js にある
const RELATED_LIMIT = 3;

// 12000（万円）→ 1億2,000万円
function formatCapital(value) {
  const oku = Math.floor(value / 10000);
  const man = value % 10000;
  return `${oku ? `${oku.toLocaleString('ja-JP')}億` : ''}${man ? `${man.toLocaleString('ja-JP')}万` : ''}円`;
}

const createItem = (label, value) =>
  element('div', '', element('dt', '', label), element('dd', '', value));

function renderCompany(company) {
  document.title = `${company.name} | 企業詳細（サンプル）`;
  $('category').textContent = company.industry;
  $('category').hidden = false;
  $('name').replaceChildren(createName(company.name));
  $('description').textContent = company.description;
  $('stats').append(
    createItem('従業員数', formatEmployees(company)),
    createItem('設立', `${company.founded}年`),
    createItem('資本金', formatCapital(company.capital)),
  );
  $('specs').append(
    createItem('業種', company.industry),
    createItem('都道府県', company.prefecture),
    createItem('上場区分', formatListed(company)),
    createItem('法人番号', company.id),
  );
  $('figures').hidden = false;
  $('profile').hidden = false;
}

function renderRelated(company, params) {
  const others = COMPANIES.filter((c) => c.industry === company.industry && c !== company);
  if (!others.length) return;
  $('related-list').append(...others.slice(0, RELATED_LIMIT).map((c) => createTile(c, params)));
  $('related-all').href = `company-search.html?${new URLSearchParams({ industry: company.industry })}`;
  $('related-all').setAttribute('aria-label', `${company.industry}の企業をすべて見る`);
  $('related').hidden = false;
}

const params = new URLSearchParams(location.search);
const company = COMPANIES.find((c) => c.id === params.get('id'));
params.delete('id');
if (params.size) $('back').href = `company-search.html?${params}`;

if (company) {
  renderCompany(company);
  renderRelated(company, params);
}
