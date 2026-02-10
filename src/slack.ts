function mustEnv(name: string): string {
  const v = process.env[name];
  if (!v || v.trim().length === 0) throw new Error(`Missing env: ${name}`);
  return v.trim();
}

export async function postToSlack(text: string): Promise<void> {
  const token = mustEnv("SLACK_BOT_TOKEN");
  const channel = mustEnv("SLACK_CHANNEL_ID");

  const res = await fetch("https://slack.com/api/chat.postMessage", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json; charset=utf-8"
    },
    body: JSON.stringify({
      channel,
      text
    })
  });

  if (!res.ok) {
    const t = await res.text().catch(() => "");
    throw new Error(`Slack HTTP error: ${res.status} ${res.statusText} ${t}`);
  }

  const json = await res.json() as { ok: boolean; error?: string };
  if (!json.ok) throw new Error(`Slack API error: ${json.error ?? "unknown"}`);
}

