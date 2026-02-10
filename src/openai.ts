import OpenAI from "openai";

function mustEnv(name: string): string {
  const v = process.env[name];
  if (!v || v.trim().length === 0) throw new Error(`Missing env: ${name}`);
  return v.trim();
}

export async function generateEditorial(textInput: string, opts: {
  model: string;
}): Promise<string> {
  const client = new OpenAI({ apiKey: mustEnv("OPENAI_API_KEY") });

  const resp = await client.responses.create({
    model: opts.model,
    input: textInput
  });

  // SDKのヘルパーがある環境もあるが、ここでは堅く自前で取り出す
  const out = extractOutputText(resp);
  if (!out || out.trim().length === 0) throw new Error("OpenAI response had no text output");
  return out.trim();
}

function extractOutputText(resp: any): string {
  // Responses API: output[] に content[] があり、type=output_text の text を拾う
  const output = resp?.output;
  if (!Array.isArray(output)) return "";

  const texts: string[] = [];
  for (const item of output) {
    const content = item?.content;
    if (!Array.isArray(content)) continue;
    for (const c of content) {
      if (c?.type === "output_text" && typeof c?.text === "string") {
        texts.push(c.text);
      }
    }
  }
  return texts.join("\n").trim();
}

