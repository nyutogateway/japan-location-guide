# JAPAN LOCATION GUIDE（静的サイト版）

WordPress テーマ（親フォルダ）から移行した Astro 製の静的サイトです。

## コマンド

```sh
npm install
npm run dev      # http://localhost:4321 で開発
npm run build    # dist/ に静的HTMLを出力
npm run preview  # ビルド結果を確認
```

※ Node 22.19 で動かすため Astro 5 系に固定しています（Astro 6 は Node 22.23 以上が必要）。

## コンテンツの編集場所

| 内容 | ファイル |
| --- | --- |
| 施設（旧：ロケーション施設 + ACF） | `src/data/locations.json` |
| お知らせ | `src/data/news.json` |
| サイトについて / プライバシーポリシー本文 | `src/data/pages.json` |
| 地域・施設タイプ・条件 | `src/data/taxonomies.json` |
| メニュー・サイドバナー・トップのスライダー / TOP PICK / ガイド文・フォーム送信先（旧：ACFオプション） | `src/data/site.json` |
| 画像 | `public/uploads/` |

施設の `slug` がそのまま URL（`/location/<slug>/`）になります。件数表示は JSON から自動で数えます。

## 検索

`/location/` は全施設をHTMLに出力しておき、ブラウザ側で絞り込みます。
URL パラメータ：`s`（キーワード）・`area` / `type` / `cond`（スラッグ、複数可）・`page`。

## お問い合わせフォーム

静的サイトのため Contact Form 7 は使えません。Formspree などのフォームサービスの送信先URLを
`src/data/site.json` の `contactForm.endpoint` に設定すると送信できるようになります（未設定の間は送信ボタンが無効）。

## デプロイ

`dist/` を任意の静的ホスティング（Cloudflare Pages / Netlify / S3 など）に置くだけです。
