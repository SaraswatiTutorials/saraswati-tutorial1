/**
 * Creates the 1-tutor and 2-tutor versions of "Tutor Options For Parent -
 * Working" in Odoo. When only one or two tutors said yes, the three-tutor
 * template still says "3 tutors have been shortlisted", shows "3. —" and has a
 * Tutor 3 button: a template's lines are fixed by Meta, so the code cannot
 * leave them out. These two have the right number, lines and buttons.
 *
 *   tutor_options_for_parent_2   "2 tutors have been shortlisted", lines 1–2, buttons Tutor 1 / Tutor 2
 *   tutor_options_for_parent_1   "1 tutor has been shortlisted", line 1, button Tutor 1
 *
 *   cd backend
 *   node scripts/createTutorOptionsTemplates.js            show what exists, change nothing
 *   node scripts/createTutorOptionsTemplates.js --create   create the missing ones as drafts
 *   node scripts/createTutorOptionsTemplates.js --submit   submit the drafts to Meta for approval
 *
 * Copied from the approved three-tutor template: the lead model, phone field,
 * account, footer and the buttons (their exact names, so the parent's tap is
 * read the same way). A template that already exists is never changed.
 * The code that fills them: utils/tutorOptionsMessage.js (buildTutorOptions).
 */
import dotenv from "dotenv";
import { TUTOR_OPTIONS_TEMPLATES, TUTOR_OPTIONS_TEMPLATES_FEWER, tutorOptionsText } from "../utils/tutorOptionsMessage.js";

dotenv.config();

const clean = (v) => String(v || "").trim().replace(/^['"]|['"]$/g, "");
const URL_ = clean(process.env.ODOO_JSONRPC_URL) || `${clean(process.env.ODOO_COMMUNITY_URL || process.env.ODOO_URL)}/jsonrpc`;
const DB = clean(process.env.ODOO_DB), USER = clean(process.env.ODOO_USERNAME), PASS = clean(process.env.ODOO_PASSWORD);
const CREATE = process.argv.includes("--create");
const SUBMIT = process.argv.includes("--submit");

const SOURCE = TUTOR_OPTIONS_TEMPLATES[0]; // tutor_options_for_parent_working

// Example values for Meta's review only (made-up people).
const DEMO = [
  "Priya Sharma", "Aarav", "Grade 8", "Maths, Science",
  "Ravi Kumar - 5 yrs exp - 2 km away", "Anita Rao - 3 yrs exp - 3.5 km away",
];

const placeholders = (count) => tutorOptionsText(count, {
  parent: "{{1}}", student: "{{2}}", grade: "{{3}}", subjects: "{{4}}",
  options: Array.from({ length: count }, (_, i) => `{{${5 + i}}}`),
});

const SPECS = [2, 1].map((count) => ({
  count,
  name: `Tutor Options For Parent - ${count} Tutor${count === 1 ? "" : "s"}`,
  template_name: TUTOR_OPTIONS_TEMPLATES_FEWER[count],
  body: placeholders(count),
  demo: DEMO.slice(0, 4 + count),
}));

async function rpc(service, method, args) {
  const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", method: "call", params: { service, method, args }, id: Date.now() }) });
  const d = await r.json();
  if (d.error) throw new Error(d.error.data?.message || d.error.message);
  return d.result;
}

const uid = await rpc("common", "authenticate", [DB, USER, PASS, {}]);
if (!uid) throw new Error("Odoo login failed");
const call = (model, method, args, kw = {}) => rpc("object", "execute_kw", [DB, uid, PASS, model, method, args, kw]);

const find = async (templateName) => (await call("whatsapp.template", "search_read",
  [[["template_name", "=", templateName]]],
  { fields: ["id", "status"], context: { active_test: false } }))[0];

// The approved three-tutor template the new ones copy their settings from.
const source = await find(SOURCE);
if (!source) throw new Error(`"${SOURCE}" not found in Odoo; nothing to copy the settings from`);
const [src] = await call("whatsapp.template", "read", [[source.id]],
  { fields: ["model_id", "phone_field", "wa_account_id", "footer_text", "lang_code", "template_type", "button_ids"] });
const srcButtons = (await call("whatsapp.template.button", "read", [src.button_ids],
  { fields: ["name", "button_type", "sequence"] })).sort((a, b) => a.sequence - b.sequence);
console.log(`${SOURCE}: #${source.id} status=${source.status} buttons=${srcButtons.map((b) => `"${b.name}"`).join(", ")}`);
if (srcButtons.length < 2) throw new Error(`"${SOURCE}" has ${srcButtons.length} button(s); expected Tutor 1/2/3`);

for (const spec of SPECS) {
  let existing = await find(spec.template_name);
  if (!existing && CREATE) {
    const buttons = srcButtons.slice(0, spec.count).map((b, i) => ({ sequence: i, name: b.name, button_type: b.button_type }));
    const id = await call("whatsapp.template", "create", [{
      name: spec.name,
      template_name: spec.template_name,
      lang_code: src.lang_code || "en",
      template_type: src.template_type || "utility",
      wa_account_id: src.wa_account_id[0],
      model_id: src.model_id[0],
      phone_field: src.phone_field || "phone",
      header_type: "none",
      body: spec.body,
      footer_text: src.footer_text || "Saraswati Tutorials",
      button_ids: buttons.map((b) => [0, 0, b]),
    }]);
    // Body variables are free text, filled by the code; example values for Meta's review.
    const vars = await call("whatsapp.template.variable", "search_read",
      [[["wa_template_id", "=", id], ["line_type", "=", "body"]]], { fields: ["id", "name"] });
    for (const v of vars) {
      const n = Number(/\d+/.exec(v.name)?.[0]);
      await call("whatsapp.template.variable", "write", [[v.id], { field_type: "free_text", demo_value: spec.demo[n - 1] }]);
    }
    console.log(`created #${id} ${spec.template_name}`);
    existing = await find(spec.template_name);
  }
  if (!existing) {
    console.log(`\n${spec.template_name}: does not exist yet (run with --create). It would be:`);
    console.log(spec.body.split("\n").map((l) => `    | ${l}`).join("\n"));
    console.log(`    buttons: ${srcButtons.slice(0, spec.count).map((b) => `"${b.name}"`).join(", ")}`);
    continue;
  }
  console.log(`${spec.template_name}: #${existing.id} status=${existing.status}`);
  if (SUBMIT) {
    if (existing.status !== "draft") {
      console.log(`  not submitted: status is ${existing.status}`);
    } else {
      await call("whatsapp.template", "button_submit_template", [[existing.id]]);
      const [{ status: after }] = await call("whatsapp.template", "read", [[existing.id]], { fields: ["status"] });
      console.log(`  submitted to Meta → ${after}`);
    }
  }
}
