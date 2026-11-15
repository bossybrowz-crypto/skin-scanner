// Netlify function: receives leads from the page and adds them to your Google Sheet.
// Needs SHEET_WEBHOOK_URL and SHEET_SECRET in Netlify (see README-NETLIFY.md).
const reply = (code, body) => ({ statusCode: code, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405, { error: "Use POST." });
  try {
    const b = JSON.parse(event.body || "{}");
    if (b.name && b.consent !== true) return reply(400, { error: "Consent is required." });
    if (b.name && b.californiaResident !== true) return reply(400, { error: "This scanner is for California residents only." });
    const row = { time: new Date().toISOString(), name: b.name, email: b.email, phone: b.phone, consent: b.consent, californiaResident: b.californiaResident, consentText: b.consentText, consentTime: b.consentTime, code: b.code, scores: b.scores, concerns: b.concerns };
    const url = process.env.SHEET_WEBHOOK_URL;
    if (url) {
      const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...row, secret: process.env.SHEET_SECRET || "" }), redirect: "follow" });
      if (!r.ok) console.error("Google Sheet webhook error", r.status);
    }
    return reply(200, { ok: true });
  } catch (e) {
    console.error(e);
    return reply(500, { error: "Could not save." });
  }
};
