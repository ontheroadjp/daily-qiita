export function buildPrompt(payload: {
  dateJST: string;
  totalItems: number;
  sinceISO: string;
  untilISO: string;
  topProducts: Array<{ product: string; mentions: number; impact: number; exampleTitles: string[] }>;
  picked: Array<{ title: string; url: string; created_at: string; stocks: number; likes: number; tags: string[]; whyPicked: string }>;
  targetChars: number;
}): string {
  return `
あなたは技術メディアの編集者です。以下の材料だけを根拠に、「直近24時間のQiita編集レポート」を日本語で書いてください。
目的は、Slackを読むだけで“今日の話題の中心”が掴め、深掘りしたい人だけがリンクを読む状態を作ることです。

# 制約（必須）
- 文字数は ${payload.targetChars} 文字前後（±300文字）。絶対に長文にしすぎない。
- 断定しない。材料から言える範囲で「傾向」「〜が目立つ」程度に留める。
- ランキング記事にしない。「量」「論点」「意味づけ」を中心に編集する。
- 代表記事は“ちょうど5本”だけ、本文末尾に番号付きで掲載（各1〜2行の要約＋URL）。
- 代表5本の引用/転載はしない（短い言い換え要約のみ）。

# 出力フォーマット（必須）
1) 先頭に「3行サマリー」
2) 「今日の主要プロダクト/サービス動向」：上位トピックを、mentionsとimpactを添えて短く（箇条書き可）
3) 「見えてきた論点」：今日の傾向を2〜4個に整理（例：運用、評価、移行、パフォ改善など）
4) 「代表5本（読むならこれ）」：番号付きで5本、各1〜2行＋URL
5) 最後に「総括」：1〜2文

# 材料
- 日付(JST): ${payload.dateJST}
- 対象期間: ${payload.sinceISO} 〜 ${payload.untilISO}
- 対象記事数: ${payload.totalItems}

## 上位プロダクト（mentions=言及記事数 / impact=反応加重合計）
${payload.topProducts.map(p =>
`- ${p.product}: mentions=${p.mentions}, impact=${p.impact}（例: ${p.exampleTitles.join(" / ")}）`
).join("\n")}

## 代表候補5本（この5本だけをリンクとして出す）
${payload.picked.map((a, i) =>
`${i + 1}. ${a.title}
   - url: ${a.url}
   - tags: ${a.tags.join(", ")}
   - stocks=${a.stocks}, likes=${a.likes}
   - picked_reason: ${a.whyPicked}`
).join("\n\n")}
`.trim();
}

