import type { QiitaItem } from "./qiita.js";
import { detectMentions } from "./normalize.js";

export type PickedArticle = {
  title: string;
  url: string;
  created_at: string;
  stocks: number;
  likes: number;
  tags: string[];
  score: number;
  whyPicked: string; // AI入力用の短い理由
};

const EDITORIAL_KEYWORDS = [
  "比較", "まとめ", "設計", "アーキテクチャ", "運用", "トラブル", "障害", "改善",
  "ベストプラクティス", "チューニング", "最適化", "検証", "評価", "ガイド"
];

export function pickTopArticles(items: QiitaItem[], opts: {
  pickK: number;
  topProducts: string[];
}): PickedArticle[] {
  const scored = items.map((it) => scoreItem(it, opts.topProducts));

  scored.sort((a, b) => b.score - a.score);

  // 代表5本は縛らない。ただし同一URLは既に排除済みの前提。
  return scored.slice(0, opts.pickK);
}

function scoreItem(it: QiitaItem, topProducts: string[]): PickedArticle {
  const tags = (it.tags ?? []).map(t => t.name);
  const mentions = detectMentions({ tags, title: it.title });

  const hitTop = mentions.some(m => m.hit && topProducts.includes(m.canonical));

  const base = it.stocks_count * 5 + it.likes_count * 2;

  const focusBonus = hitTop ? 30 : 0;
  const editorialBonus = EDITORIAL_KEYWORDS.some(k => it.title.includes(k)) ? 15 : 0;

  const score = base + focusBonus + editorialBonus;

  const whyParts: string[] = [];
  if (hitTop) whyParts.push("主要トレンドに直結");
  if (editorialBonus) whyParts.push("編集価値が高い（比較/設計/運用/評価など）");
  if (whyParts.length === 0) whyParts.push("反応が大きい");

  return {
    title: it.title,
    url: it.url,
    created_at: it.created_at,
    stocks: it.stocks_count,
    likes: it.likes_count,
    tags,
    score,
    whyPicked: whyParts.join("・")
  };
}

