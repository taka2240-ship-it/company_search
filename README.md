# company_search

UI のデザインルールと、それに沿った企業検索画面のサンプル。

- [デザイン仕様](docs/design-system.md)
- `styles/tokens.css`: デザイントークン（Ant Design 基準）
- `styles/components.css`: 共通部品
- `samples/company-search.html`: サンプル画面。ブラウザで直接開ける（企業データはすべて架空）

```sh
npm run lint:design   # デザインルール違反の検査
npm test              # 検査スクリプトのテスト
```

Node.js 20 以上で動く。依存パッケージのインストールは不要。
