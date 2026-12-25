// Netlify function: analyzes a selfie with the Anthropic API.
// Uses ANTHROPIC_API_KEY if you set one in Netlify; otherwise Netlify AI Gateway supplies the key and base URL.
const SCHEMA = '{"error":null,"summary":["para 1","para 2","para 3"],"metrics":{"wrinkles":{"score":0-100,"note":"1 sentence","regions":[{"area":"Left eye area","note":"Fine lines visible"}]},"pores":{},"redness":{},"moisture":{},"pigmentation":{},"texture":{},"acne":{}},"concerns":["fine_lines|large_pores|redness|dark_spots|uneven_texture|acne|dryness"],"findings":{"pores":{"forehead":0,"left_cheek":0,"right_cheek":0},"wrinkles":{"deep":0,"shallow":0,"most_visible":"between brows"},"pigmentation":{"score":0-100},"dark_circles":{"type":"Pigmented|Vascular|Structural|None"},"hydration":{"severity":0-5,"percent_of_face":0-100}}}';
const PROMPT = "You are a cosmetic skin analysis assistant for an aesthetics clinic. Study this selfie and report only visible, cosmetic characteristics. Never diagnose disease and never assess moles or lesions. If there is no clear face, or the photo is too dark or blurry, return {\"error\":\"short reason\"}. Otherwise return ONLY JSON shaped like: " + SCHEMA + ". Scores are 0-100 where higher means clearer or healthier skin. Fill all 7 metrics, each with a 1-sentence note and 1-3 regions (for example Nose, Left cheek, Right cheek, Forehead, Chin, Left eye area). Write a 3-paragraph encouraging, realistic summary, and pick 2-5 concerns from the allowed list. Also fill findings with careful visual estimates: pores are counts of visibly enlarged pores per region, wrinkles are counts of deep and shallow lines, pigmentation score is 0-100 where higher means more even tone, dark circle type is one of Pigmented, Vascular, Structural or None, and hydration severity is 0-5 where higher means drier, with the percent of the face affected. Be accurate for all skin tones and do not exaggerate. Threading is not available: never recommend, offer or suggest threading as a service or add-on anywhere in your response. Eyebrow waxing is not available. Never recommend or mention eyebrow waxing, brow wax or brow shading wax as a Bossy Browz service. Other waxing (nose, ear, lip, chin, underarm, bald head) is still offered.";

const reply = (code, body) => Response.json(body, { status: code });

function extractJson(text) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1] : text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(raw);
}

export default async (req) => {
  const KEY = process.env.ANTHROPIC_API_KEY;
  const MODEL = process.env.CLAUDE_MODEL || "claude-sonnet-5-5";
  const BASE_URL = (process.env.ANTHROPIC_BASE_URL || "https://api.anthropic.com").replace(/\/$/, "");
  if (req.method !== "POST") return reply(405, { error: "Use POST." });
  if (!KEY) return reply(500, { error: "Server is missing ANTHROPIC_API_KEY." });
  try {
    const body = JSON.parse((await req.text()) || "{}");
    const m = /^data:(image\/(?:jpeg|png|webp|gif));base64,(.+)$/.exec(body.image || "");
    if (!m) return reply(400, { error: "Send a JPEG, PNG or WebP photo." });
    const r = await fetch(BASE_URL + "/v1/messages", {
      method: "POST",
      headers: { "x-api-key": KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: 3000,
        messages: [{ role: "user", content: [
          { type: "image", source: { type: "base64", media_type: m[1], data: m[2] } },
          { type: "text", text: PROMPT }
        ] }]
      })
    });
    const data = await r.json();
    if (!r.ok) return reply(502, { error: (data && data.error && data.error.message) || "The Claude API returned an error." });
    const text = (data.content || []).filter(b => b.type === "text").map(b => b.text).join("");
    return reply(200, extractJson(text));
  } catch (e) {
    console.error(e);
    return reply(500, { error: "Scan failed. Please try again." });
  }
};
