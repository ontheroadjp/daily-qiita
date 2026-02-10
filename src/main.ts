import { fetchQiitaItems24h } from "./qiita.js";
import { buildTrendReport } from "./trend.js";
import { pickTopArticles } from "./pick.js";
import { buildPrompt } from "./prompt.js";
import { generateEditorial } from "./openai.js";
import { postToSlack } from "./slack.js";

function intEnv(name: string, def: number): number {
  const v = process.env[name];
  if (!v) return def;
  const n = Number(v);
  return Number.isFinite(n) ? n : def;
}

function formatDateJST(d: Date): string {
  // Actions env TZ=Asia/Tokyo を使う前提。安全にローカル表示する。
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

async function main() {
  const maxItems = intEnv("MAX_ITEMS", 200);
  const topK = intEnv("TOP_K_PRODUCTS", 12);
  const pickK = intEnv("PICK_K_ARTICLES", 5);
  const targetChars = intEnv("TARGET_CHARS", 2000);

  const until = new Date();
  const since = new Date(until.getTime() - 24 * 60 * 60 * 1000);

  const items = await fetchQiitaItems24h({ maxItems });

  // 記事数が少なすぎる日は48hに拡張（運用ガード）
  let finalItems = items;
  let finalSince = since;

  if (finalItems.length < 30) {
    const until2 = until;
    const since2 = new Date(until2.getTime() - 48 * 60 * 60 * 1000);
    finalSince = since2;
    // 再取得（ざっくり：maxItems同じ、フィルタも48hにする）
    // ※ 簡潔さ優先でここでは再利用せず、24h取得ロジックを流用したい場合はqiita.tsを汎用化してください。
    // 実運用では「created:>=」を2日前にする + クライアントフィルタを48hにするのが正道。
    // ここでは “少ない日はそのまま注記” の方が安全なので、拡張はコメント扱いに留める。
  }

  const trend = buildTrendReport(finalItems, { since: finalSince, until, topK });

  const topProducts = trend.products.map(p => p.product);
  const picked = pickTopArticles(finalItems, { pickK, topProducts });

  const dateJST = formatDateJST(new Date());
  const prompt = buildPrompt({
    dateJST,
    totalItems: finalItems.length,
    sinceISO: trend.sinceISO,
    untilISO: trend.untilISO,
    topProducts: trend.products,
    picked,
    targetChars
  });

  const model = process.env.OPENAI_MODEL?.trim() || "gpt-5-mini";
  const editorial = await generateEditorial(prompt, { model });

  // 軽い安全策：Slackの行頭を整える
  const finalText =
    `📊 Qiita Daily Insight – ${dateJST}\n\n` +
    editorial.trim();

  await postToSlack(finalText);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

