import type { QiitaItem } from "./qiita.js";
import { detectMentions } from "./normalize.js";

export type ProductTrend = {
  product: string;
  mentions: number;         // 言及記事数
  impact: number;           // stocks/likes加重
  exampleTitles: string[];  // 例（最大3）
};

export type TrendReport = {
  totalItems: number;
  sinceISO: string;
  untilISO: string;
  products: ProductTrend[]; // 上位
};

export function buildTrendReport(items: QiitaItem[], opts: {
  since: Date;
  until: Date;
  topK: number;
}): TrendReport {
  const map = new Map<string, ProductTrend>();

  for (const it of items) {
    const tags = (it.tags ?? []).map(t => t.name);
    const mentions = detectMentions({ tags, title: it.title });

    const impact = it.stocks_count * 5 + it.likes_count * 2;

    for (const m of mentions) {
      if (!m.hit) continue;
      const cur = map.get(m.canonical) ?? {
        product: m.canonical,
        mentions: 0,
        impact: 0,
        exampleTitles: []
      };

      cur.mentions += 1;
      cur.impact += impact;
      if (cur.exampleTitles.length < 3) cur.exampleTitles.push(it.title);

      map.set(m.canonical, cur);
    }
  }

  const products = Array.from(map.values())
    .filter(p => p.mentions >= 2) // 1件だけはノイズになりやすいので除外（必要なら調整）
    .sort((a, b) => {
      // 量を主軸、同点ならimpact
      if (b.mentions !== a.mentions) return b.mentions - a.mentions;
      return b.impact - a.impact;
    })
    .slice(0, opts.topK);

  return {
    totalItems: items.length,
    sinceISO: opts.since.toISOString(),
    untilISO: opts.until.toISOString(),
    products
  };
}

