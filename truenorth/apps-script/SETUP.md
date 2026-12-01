# True North signup sheet

Signups are stored in a Google Sheet. Follow-up email is sent by hand from marius@cuspforesight.com. The reflection text never leaves the person's device and is not written to the sheet.

1. Create a new Google Sheet. Name it something you will recognise, such as True North signups. You can leave the first row empty. The script adds the column headings on the first signup.
2. In that Sheet, open Extensions, then Apps Script.
3. Replace the contents of Code.gs with the script in this folder (`truenorth/apps-script/Code.gs`). Save.
4. Deploy as a web app. Choose Execute as: Me, and Who has access: Anyone. Copy the web app URL. (Anyone means the form can post to it. The Sheet itself stays private to you.)
5. Paste that URL into `TRUENORTH_SHEET_ENDPOINT` in `truenorth/config.js` and publish the site. Until the URL is there, the form is visible and the send button stays switched off.

Columns written: timestamp (set by the script), name, email, consent, the exact consent sentence, compass type, interest_map_mirror (true or false), and the source (`truenorth-2`). Nothing else is stored. The reflection text is never a column.

Unsubscribes and deletion requests arrive by reply to marius@cuspforesight.com. Keep those records yourself for POPIA and GDPR.
