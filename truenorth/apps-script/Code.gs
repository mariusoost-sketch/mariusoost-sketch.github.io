/**
 * True North signups.
 * Deploy as a web app: execute as me, anyone can access.
 * The sheet this script is bound to receives one row per signup.
 * Reflections are not accepted. Only the fields below are written.
 */
var HEADERS = [
  "timestamp",
  "name",
  "email",
  "consent",
  "consent_text",
  "compass_type",
  "interest_map_mirror",
  "source"
];

function doPost(e) {
  var data = {};
  try {
    data = JSON.parse((e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "unreadable" });
  }

  var email = String(data.email || "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return json_({ ok: false, error: "email" });
  }
  if (data.consent !== true && String(data.consent) !== "true") {
    return json_({ ok: false, error: "consent" });
  }

  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var interested = data.interest_map_mirror === true || String(data.interest_map_mirror) === "true";
  appendByHeader_(sheet, {
    timestamp: new Date(),
    name: clip_(data.name, 120),
    email: email,
    consent: true,
    consent_text: clip_(data.consent_text, 500),
    compass_type: clip_(data.compass_type, 80),
    interest_map_mirror: interested,
    source: clip_(data.source, 200)
  });
  return json_({ ok: true });
}

function ensureHeaders_(sheet) {
  var first = String(sheet.getRange(1, 1).getValue() || "");
  if (!first) {
    sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]);
    sheet.setFrozenRows(1);
    return;
  }
  var width = Math.max(sheet.getLastColumn(), 1);
  var headers = sheet.getRange(1, 1, 1, width).getValues()[0].map(String);
  if (headers.indexOf("interest_map_mirror") === -1) {
    sheet.getRange(1, headers.length + 1).setValue("interest_map_mirror");
  }
}

function appendByHeader_(sheet, row) {
  ensureHeaders_(sheet);
  var width = Math.max(sheet.getLastColumn(), HEADERS.length);
  var headers = sheet.getRange(1, 1, 1, width).getValues()[0].map(String);
  var values = headers.map(function (name) {
    return row[name] != null ? row[name] : "";
  });
  sheet.appendRow(values);
}

function clip_(value, max) {
  return String(value || "").replace(/[\r\n]+/g, " ").trim().slice(0, max);
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
