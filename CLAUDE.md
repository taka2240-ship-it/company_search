# company_search

## UI を触るとき

- 始める前に `docs/design-system.md` を読み、従う。主軸は Apple Human Interface Guidelines。他のデザインシステムの尺度を混ぜない。
- 色・余白・文字などは `styles/tokens.css` の変数を使う。直接の値は書かない。
- まず `styles/components.css` の既存の部品を使う。画面の手本は `samples/company-search.html`（一覧）と `samples/company-detail.html`（詳細）。
- トークンを増やす・変えるときは、`docs/design-system.md` も同じコミットで直す。
- 終える前に `npm run lint:design` と `npm test` を通し、320 / 768 / 1280px 幅とダークモードの表示を確認する。
- lint を通すために検査をゆるめない。例外は同じ行に `design-lint-ignore: 理由` を書く。
