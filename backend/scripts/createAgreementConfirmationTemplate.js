/**
 * Creates the "Tutor Agreement Signed" WhatsApp template in Odoo — the
 * confirmation a tutor gets once they have signed the Tutor Engagement
 * Agreement in Odoo Sign (whether it was sent from Odoo or from the admin
 * panel). On res.partner, like the other tutor templates, with free-text
 * {{1}} tutor name and {{2}} when it was signed.
 *
 *   cd backend
 *   node scripts/createAgreementConfirmationTemplate.js            show what exists, change nothing
 *   node scripts/createAgreementConfirmationTemplate.js --create   create it as a draft
 *   node scripts/createAgreementConfirmationTemplate.js --submit   submit the draft to Meta for approval
 *
 * A template that already exists is never changed.
 * The code that sends it: utils/agreementConfirmation.js (called after every
 * agreement sync, and by POST /api/agreements/confirm/:id).
 */
import dotenv from "dotenv";
dotenv.config();

const clean = (v) => String(v || "").trim().replace(/^['"]|['"]$/g, "");
const URL_ = clean(process.env.ODOO_JSONRPC_URL) || `${clean(process.env.ODOO_COMMUNITY_URL || process.env.ODOO_URL)}/jsonrpc`;
const DB = clean(process.env.ODOO_DB), USER = clean(process.env.ODOO_USERNAME), PASS = clean(process.env.ODOO_PASSWORD);
const CREATE = process.argv.includes("--create");
const SUBMIT = process.argv.includes("--submit");

export const SPEC = {
  name: "Tutor Agreement Signed",
  template_name: process.env.WHATSAPP_AGREEMENT_SIGNED_TEMPLATE || "tutor_agreement_signed",
  header_text: "Tutor Agreement Confirmation", // no emoji: WhatsApp refuses them in headers
  body:
    "Hello *{{1}}*,\n\n" +
    "Thank you! Your *Tutor Engagement Agreement* with Saraswati Tutorials has been *signed successfully* on {{2}}. 🎉\n\n" +
    "You are now eligible to receive:\n" +
    "• Parent contact details\n" +
    "• Exact assignment location\n" +
    "• Demo/class timing updates\n\n" +
    "_Our team will contact you with the next steps for your tuition assignment._",
  footer_text: "Saraswati Tutorials · Tutor Verification Team",
  demo: ["Ravi Kumar", "2 Dec 2026, 4:30 pm"],
  button: { name: "Open Tutor Portal", url_type: "static", website_url: "https://saraswatitutorial.com/teacher/login" },
};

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

const find = async () => (await call("whatsapp.template", "search_read",
  [[["template_name", "=", SPEC.template_name]]],
  { fields: ["id", "status"], context: { active_test: false } }))[0];

async function show(id) {
  const [t] = await call("whatsapp.template", "read", [[id]],
    { fields: ["name", "template_name", "status", "model", "phone_field", "header_text", "variable_ids", "button_ids", "body"] });
  const vars = t.variable_ids.length ? await call("whatsapp.template.variable", "read", [t.variable_ids],
    { fields: ["name", "line_type", "field_type", "demo_value"] }) : [];
  const btns = t.button_ids.length ? await call("whatsapp.template.button", "read", [t.button_ids],
    { fields: ["name", "url_type", "website_url"] }) : [];
  console.log(`  #${id} ${t.name} [${t.template_name}] status=${t.status} model=${t.model} phone=${t.phone_field}`);
  console.log(`    header: ${t.header_text}`);
  console.log(t.body.split("\n").map((l) => `    | ${l}`).join("\n"));
  for (const v of vars) console.log(`    var ${v.name} (${v.line_type}, ${v.field_type}) example="${v.demo_value}"`);
  for (const b of btns) console.log(`    button "${b.name}" ${b.url_type} ${b.website_url}`);
  return vars;
}

let existing = await find();
if (!existing && CREATE) {
  const [partnerModel] = await call("ir.model", "search_read", [[["model", "=", "res.partner"]]], { fields: ["id"] });
  const [account] = await call("whatsapp.account", "search_read", [[]], { fields: ["id"], limit: 1 });
  if (!account) throw new Error("No WhatsApp account in Odoo");

  const id = await call("whatsapp.template", "create", [{
    name: SPEC.name,
    template_name: SPEC.template_name,
    lang_code: "en",
    template_type: "utility",
    wa_account_id: account.id,
    model_id: partnerModel.id,
    phone_field: "phone",
    header_type: "text",
    header_text: SPEC.header_text,
    body: SPEC.body,
    footer_text: SPEC.footer_text,
    button_ids: [[0, 0, {
      sequence: 0, name: SPEC.button.name, button_type: "url",
      url_type: SPEC.button.url_type, website_url: SPEC.button.website_url,
    }]],
  }]);
  console.log(`created #${id}`);
  existing = await find();

  // Both body variables are free text, filled by the code; example values for Meta's review
  const vars = await call("whatsapp.template.variable", "search_read",
    [[["wa_template_id", "=", existing.id], ["line_type", "=", "body"]]], { fields: ["id", "name"] });
  for (const v of vars) {
    const n = Number(/\d+/.exec(v.name)?.[0]);
    await call("whatsapp.template.variable", "write", [[v.id], { field_type: "free_text", demo_value: SPEC.demo[n - 1] }]);
  }
  console.log("example values set");
}

if (!existing) {
  console.log(`"${SPEC.template_name}" does not exist yet (run with --create)`);
  process.exit(0);
}
await show(existing.id);

if (SUBMIT) {
  const [{ status }] = await call("whatsapp.template", "read", [[existing.id]], { fields: ["status"] });
  if (status !== "draft") {
    console.log(`not submitted: status is ${status}`);
  } else {
    await call("whatsapp.template", "button_submit_template", [[existing.id]]);
    const [{ status: after }] = await call("whatsapp.template", "read", [[existing.id]], { fields: ["status"] });
    console.log(`submitted to Meta → ${after}`);
  }
}
