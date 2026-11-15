// Paste this into a Google Sheet: Extensions > Apps Script. See README.md for the steps.
// Change SECRET to any long random text, and use the same text for SHEET_SECRET on your server.
const SECRET = "change-me-to-a-long-random-text";
const HEADERS = ["Time", "Name", "Email", "Phone", "Opted in", "Opt-in time", "Opt-in text", "Scan code", "Scores", "Concerns", "California resident"];

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  if (d.secret !== SECRET) return out({ ok: false, error: "bad secret" });

  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0];
  if (sh.getLastRow() === 0) sh.appendRow(HEADERS);

  // Second message for the same person: add scan code, scores and concerns to their row.
  if (!d.name && d.email) {
    const last = sh.getLastRow();
    if (last > 1) {
      const emails = sh.getRange(2, 3, last - 1, 1).getValues();
      for (let i = emails.length - 1; i >= 0; i--) {
        if (String(emails[i][0]).toLowerCase() === String(d.email).toLowerCase()) {
          sh.getRange(i + 2, 8, 1, 3).setValues([[d.code || "", JSON.stringify(d.scores || {}), (d.concerns || []).join(", ")]]);
          return out({ ok: true });
        }
      }
    }
  }

  sh.appendRow([
    d.time || new Date().toISOString(), d.name || "", d.email || "", "'" + (d.phone || ""),
    d.consent ? "Yes" : "No", d.consentTime || "", d.consentText || "",
    d.code || "", JSON.stringify(d.scores || {}), (d.concerns || []).join(", "), d.californiaResident ? "Yes" : "No"
  ]);
  return out({ ok: true });
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

// Deletes rows older than 12 months, as the privacy policy says.
// In Apps Script open Triggers (clock icon) > Add Trigger > deleteOldRows > Time-driven > Month timer.
function deleteOldRows() {
  const sh = SpreadsheetApp.getActiveSpreadsheet().getSheets()[0], last = sh.getLastRow();
  if (last < 2) return;
  const cutoff = new Date(); cutoff.setFullYear(cutoff.getFullYear() - 1);
  const times = sh.getRange(2, 1, last - 1, 1).getValues();
  for (let i = times.length - 1; i >= 0; i--) {
    const t = new Date(times[i][0]);
    if (!isNaN(t) && t < cutoff) sh.deleteRow(i + 2);
  }
}
