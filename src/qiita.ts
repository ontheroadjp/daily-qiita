export type QiitaTag = { name: string };
export type QiitaItem = {
  id: string;
  title: string;
  url: string;
  created_at: string;
  likes_count: number;
  stocks_count: number;
  tags: QiitaTag[];
  body?: string;
};

const QIITA_API = "https://qiita.com/api/v2";

function mustGetEnv(name: string): string | undefined {
  const v = process.env[name];
  return v && v.trim().length > 0 ? v.trim() : undefined;
}

function toISO(dt: Date): string {
  return dt.toISOString();
}

export async function fetchQiitaItems24h(opts: {
  maxItems: number;
}): Promise<QiitaItem[]> {
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  // APIの検索は日付粒度が扱いやすいので “昨日の日付” で広めに拾ってからクライアントで24h厳密フィルタ。
  const y = since.getUTCFullYear();
  const m = String(since.getUTCMonth() + 1).padStart(2, "0");
  const d = String(since.getUTCDate()).padStart(2, "0");
  const query = `created:>=${y}-${m}-${d}`;

  const token = mustGetEnv("QIITA_TOKEN");
  const headers: Record<string, string> = {
    "Accept": "application/json"
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const perPage = 100;
  const pages = Math.ceil(Math.min(opts.maxItems, 500) / perPage); // safety cap
  const out: QiitaItem[] = [];

  for (let page = 1; page <= pages; page++) {
    const url = new URL(`${QIITA_API}/items`);
    url.searchParams.set("page", String(page));
    url.searchParams.set("per_page", String(perPage));
    url.searchParams.set("query", query);

    const res = await fetch(url.toString(), { headers });
    if (!res.ok) {
      const t = await res.text().catch(() => "");
      throw new Error(`Qiita API error: ${res.status} ${res.statusText} ${t}`);
    }
    const items = (await res.json()) as QiitaItem[];
    if (!Array.isArray(items) || items.length === 0) break;

    for (const it of items) {
      out.push(it);
      if (out.length >= opts.maxItems) break;
    }
    if (out.length >= opts.maxItems) break;
  }

  // 厳密24hフィルタ
  const filtered = out.filter((it) => {
    const created = new Date(it.created_at);
    return created.getTime() >= since.getTime() && created.getTime() <= now.getTime();
  });

  // bodyは重いのでデフォルト返却に含めない（必要なら個別取得）。
  // Qiita API v2 では items から body が返ることもあるが、環境差があるので期待しない。
  return dedupeByUrl(filtered);
}

function dedupeByUrl(items: QiitaItem[]): QiitaItem[] {
  const seen = new Set<string>();
  const out: QiitaItem[] = [];
  for (const it of items) {
    if (seen.has(it.url)) continue;
    seen.add(it.url);
    out.push(it);
  }
  return out;
}

