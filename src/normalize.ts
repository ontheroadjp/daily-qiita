export type Mention = {
  canonical: string;      // 正規化名（例: "OpenAI"）
  hit: boolean;
  sources: string[];      // "tag" | "title" | "body"
};

type Rule = {
  canonical: string;
  tag?: string[];         // タグ一致
  title?: RegExp[];       // タイトル一致
  body?: RegExp[];        // 本文一致（MVPでは薄め推奨）
};

const RULES: Rule[] = [
  {
    canonical: "OpenAI",
    tag: ["OpenAI", "ChatGPT", "GPT", "gpt", "o1", "o3", "o4", "gpt-4", "gpt-4o", "gpt-5"],
    title: [/\bOpenAI\b/i, /\bChatGPT\b/i, /\bGPT[- ]?\d(\.\d+)?\b/i, /\bo[1345]\b/i]
  },
  {
    canonical: "LangChain",
    tag: ["LangChain"],
    title: [/\bLangChain\b/i]
  },
  {
    canonical: "Next.js",
    tag: ["Next.js", "Nextjs", "NextJS"],
    title: [/\bNext\.?js\b/i, /\bApp Router\b/i]
  },
  {
    canonical: "React",
    tag: ["React"],
    title: [/\bReact\b/i]
  },
  {
    canonical: "Vercel",
    tag: ["Vercel"],
    title: [/\bVercel\b/i]
  },
  {
    canonical: "Supabase",
    tag: ["Supabase"],
    title: [/\bSupabase\b/i]
  },
  {
    canonical: "Firebase",
    tag: ["Firebase"],
    title: [/\bFirebase\b/i]
  },
  {
    canonical: "Kubernetes",
    tag: ["Kubernetes", "k8s"],
    title: [/\bKubernetes\b/i, /\bk8s\b/i]
  },
  {
    canonical: "Docker",
    tag: ["Docker"],
    title: [/\bDocker\b/i]
  },
  {
    canonical: "AWS",
    tag: ["AWS", "Lambda", "ECS", "EKS", "S3", "CloudFront", "DynamoDB", "RDS"],
    title: [/\bAWS\b/i, /\bLambda\b/i, /\bECS\b/i, /\bEKS\b/i, /\bS3\b/i, /\bRDS\b/i]
  },
  {
    canonical: "GCP",
    tag: ["GCP", "GoogleCloud", "Cloud Run", "BigQuery", "GKE"],
    title: [/\bGCP\b/i, /\bCloud Run\b/i, /\bBigQuery\b/i, /\bGKE\b/i]
  },
  {
    canonical: "Azure",
    tag: ["Azure"],
    title: [/\bAzure\b/i]
  },
  {
    canonical: "PostgreSQL",
    tag: ["PostgreSQL", "Postgres"],
    title: [/\bPostgreSQL\b/i, /\bPostgres\b/i]
  },
  {
    canonical: "MySQL",
    tag: ["MySQL"],
    title: [/\bMySQL\b/i]
  },
  {
    canonical: "Redis",
    tag: ["Redis"],
    title: [/\bRedis\b/i]
  },
  {
    canonical: "GitHub Actions",
    tag: ["GitHub Actions"],
    title: [/\bGitHub Actions\b/i]
  }
];

function normalizeTagName(s: string): string {
  return s.trim();
}

export function detectMentions(input: {
  tags: string[];
  title: string;
  body?: string;
}): Mention[] {
  const tags = new Set(input.tags.map(normalizeTagName));
  const title = input.title ?? "";
  const body = input.body ?? "";

  const out: Mention[] = [];

  for (const rule of RULES) {
    const sources: string[] = [];
    let hit = false;

    if (rule.tag?.some((t) => tags.has(t))) {
      hit = true;
      sources.push("tag");
    }
    if (rule.title?.some((re) => re.test(title))) {
      hit = true;
      sources.push("title");
    }
    // MVPでは本文はノイズ源。必要なら後でON。
    if (rule.body?.some((re) => re.test(body))) {
      hit = true;
      sources.push("body");
    }

    out.push({ canonical: rule.canonical, hit, sources });
  }

  return out;
}

