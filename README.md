# company_search

UI のデザインルールと、それに沿った企業検索画面のサンプル。

- [デザイン仕様](docs/design-system.md)
- `styles/tokens.css`: デザイントークン（Apple の Web サイト基準、ライト・ダーク対応）
- `styles/components.css`: 共通部品
- `samples/company-search.html`: 検索画面のサンプル。ブラウザで直接開ける
- `samples/company-detail.html`: 詳細画面のサンプル。検索結果の会社名から開く
- `samples/companies.js`: 両画面で共有するデータ（すべて架空）と表示部品

```sh
npm run lint:design   # デザインルール違反の検査
npm test              # 検査スクリプトのテスト
```

Node.js 20 以上で動く。依存パッケージのインストールは不要。
