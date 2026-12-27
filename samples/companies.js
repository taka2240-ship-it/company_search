'use strict';

// 検索画面と詳細画面で共有するデータと表示部品

// すべて架空のデータ。法人番号も実在しない 0 始まりの値にしている。
// [会社名, 業種, 都道府県, 従業員数, 設立年, 上場しているか, 資本金（万円）, 事業内容]
const COMPANIES = [
  ['サンプル青葉システム株式会社', '情報通信', '東京都', 1240, 1998, true, 50000,
    '企業向け業務システムの設計・開発と、導入後の運用を手がける。'],
  ['サンプル朝日台製作所株式会社', '製造', '愛知県', 3860, 1952, true, 1200000,
    '自動車向けの金属部品を製造し、国内の工場から供給する。'],
  ['サンプル一番星物流株式会社', '運輸', '大阪府', 720, 1974, false, 8000,
    '関西を中心に、食品と日用品の倉庫保管と配送を行う。'],
  ['サンプル海風フーズ株式会社', '製造', '静岡県', 410, 1983, false, 5000,
    '水産加工品と冷凍食品を製造し、小売店や飲食店に販売する。'],
  ['サンプル大橋建設株式会社', '建設', '福岡県', 285, 1967, false, 9500,
    '公共施設と集合住宅の設計・施工、改修工事を請け負う。'],
  ['サンプル風見デザイン合同会社', 'サービス', '東京都', 18, 2016, false, 300,
    '企業のロゴ、Webサイト、印刷物のデザインを制作する。'],
  ['サンプル北の森商事株式会社', '卸売・小売', '北海道', 560, 1971, false, 7000,
    '道内の農産物と加工食品を仕入れ、全国の小売店に卸す。'],
  ['サンプルくじら精機株式会社', '製造', '長野県', 1530, 1961, true, 320000,
    '産業機械向けの精密部品と計測機器を製造する。'],
  ['サンプル駒鳥ソフトウェア株式会社', '情報通信', '福岡県', 95, 2011, false, 3000,
    '中小企業向けの予約管理・顧客管理ソフトウェアを開発する。'],
  ['サンプル桜坂ホールディングス株式会社', '卸売・小売', '東京都', 8200, 1989, true, 2500000,
    '食品スーパーと生活雑貨店を展開するグループの経営を管理する。'],
  ['サンプル信濃高原ファーム株式会社', '農林水産', '長野県', 64, 2004, false, 1000,
    '高原野菜の栽培と、直売所・通信販売での販売を行う。'],
  ['サンプル鈴音メディカル株式会社', '医療・福祉', '大阪府', 1100, 1995, true, 180000,
    '病院向けの医療機器の販売と、保守点検を行う。'],
  ['サンプル瀬戸内マリン株式会社', '運輸', '広島県', 340, 1978, false, 6000,
    '瀬戸内海の島を結ぶ旅客船と貨物船を運航する。'],
  ['サンプル空色エナジー株式会社', '電気・ガス', '愛知県', 2150, 1969, true, 900000,
    '太陽光と風力による発電所を運営し、電力を供給する。'],
  ['サンプル月見里不動産株式会社', '不動産', '神奈川県', 130, 1987, false, 10000,
    'オフィスと住宅の賃貸、売買の仲介、建物の管理を行う。'],
  ['サンプル富士見クラウド株式会社', '情報通信', '東京都', 310, 2014, false, 20000,
    'クラウド環境の構築と、セキュリティの監視サービスを提供する。'],
  ['サンプル北斗土木株式会社', '建設', '北海道', 175, 1959, false, 4500,
    '道路、橋、河川の土木工事と除雪作業を請け負う。'],
  ['サンプルみなと介護サービス株式会社', '医療・福祉', '神奈川県', 890, 2001, false, 9000,
    '訪問介護と通所介護の事業所、有料老人ホームを運営する。'],
  ['サンプル紅葉堂株式会社', '卸売・小売', '京都府', 42, 1934, false, 1000,
    '和菓子を製造し、京都市内の店舗と通信販売で販売する。'],
  ['サンプル八雲テクノ株式会社', '製造', '広島県', 99, 1992, false, 2000,
    '金型の設計・製作と、樹脂部品の試作を行う。'],
  ['サンプル夕凪リゾート株式会社', 'サービス', '静岡県', 100, 1985, false, 5000,
    '海沿いの宿泊施設と飲食店を運営する。'],
  ['サンプル若竹ロジスティクス株式会社', '運輸', '愛知県', 1000, 1976, true, 150000,
    '製造業向けの輸送と、物流拠点の運営を請け負う。'],
].map(([name, industry, prefecture, employees, founded, listed, capital, description], i) => ({
  id: String(i + 1).padStart(13, '0'),
  name, industry, prefecture, employees, founded, listed, capital, description,
}));

const $ = (id) => document.getElementById(id);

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

// 検索条件（params）を引き継いで、詳細から同じ検索結果に戻れるようにする
function detailLink(company, params) {
  const query = new URLSearchParams(params);
  query.set('id', company.id);
  const link = document.createElement('a');
  link.className = 'link';
  link.href = `company-detail.html?${query}`;
  link.textContent = company.name;
  return link;
}

const formatEmployees = (company) => `${company.employees.toLocaleString('ja-JP')}人`;

const listedTag = (company) =>
  span(company.listed ? '上場' : '非上場', company.listed ? 'tag tag-success' : 'tag');

function createRow(company, params) {
  const row = document.createElement('tr');
  row.setAttribute('role', 'row');
  const name = cell('th', 'rowheader', '', detailLink(company, params));
  name.scope = 'row';
  name.append(span(company.id, 'sub-text numeric'));
  row.append(
    name,
    cell('td', 'cell', '業種', company.industry),
    cell('td', 'cell', '都道府県', company.prefecture),
    cell('td', 'cell', '従業員数', formatEmployees(company), 'numeric'),
    cell('td', 'cell', '設立', `${company.founded}年`, 'numeric'),
    cell('td', 'cell', '上場区分', listedTag(company)),
  );
  return row;
}
