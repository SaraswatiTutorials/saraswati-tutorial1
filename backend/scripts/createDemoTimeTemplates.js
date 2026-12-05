/**
 * Creates the three Odoo WhatsApp templates for demo scheduling (Panel 2
 * step 7, utils/demoSchedule.js). All on res.partner with free-text
 * variables, like the other templates the backend fills in itself.
 *
 *   demo_time_request        parent: "Pick demo time" link button → the demo time page
 *   demo_time_tutor_confirm  tutor: the time the parent picked, "Yes, I can" / "Need another time"
 *   demo_time_confirmed      parent: the demo is confirmed
 *
 *   cd backend
 *   node scripts/createDemoTimeTemplates.js            show what exists, change nothing
 *   node scripts/createDemoTimeTemplates.js --create   create the missing ones as drafts
 *   node scripts/createDemoTimeTemplates.js --submit   submit the drafts to Meta for approval
 *
 * A template that already exists is never changed.
 */
import dotenv from "dotenv";
import {
  DEMO_LINK_TEMPLATE, TUTOR_CONFIRM_TEMPLATE, PARENT_CONFIRMED_TEMPLATE, DEMO_URL,
  linkMessage, tutorAskMessage, parentConfirmedMessage,
} from "../utils/demoSchedule.js";

dotenv.config();

const clean = (v) => String(v || "").trim().replace(/^['"]|['"]$/g, "");
const URL_ = clean(process.env.ODOO_JSONRPC_URL) || `${clean(process.env.ODOO_COMMUNITY_URL || process.env.ODOO_URL)}/jsonrpc`;
const DB = clean(process.env.ODOO_DB), USER = clean(process.env.ODOO_USERNAME), PASS = clean(process.env.ODOO_PASSWORD);
const CREATE = process.argv.includes("--create");
const SUBMIT = process.argv.includes("--submit");

export const SPECS = [
  {
    name: "Demo Time Request",
    template_name: DEMO_LINK_TEMPLATE,
    body: linkMessage({ parentName: "{{1}}", tutorName: "{{2}}", studentName: "{{3}}" }),
    demo: ["Priya Sharma", "Ravi Kumar", "Aarav"],
    // Dynamic: the code adds the parent's own token after DEMO_URL
    buttons: [{ sequence: 0, name: "Pick demo time", button_type: "url", url_type: "dynamic", website_url: DEMO_URL }],
  },
  {
    name: "Demo Time Tutor Confirm",
    template_name: TUTOR_CONFIRM_TEMPLATE,
    body: tutorAskMessage({ tutorName: "{{1}}", parentName: "{{2}}", student: "{{3}}", pick: { dateLabel: "{{4}}", slotLabel: "{{5}}" } }),
    demo: ["Ravi", "Priya Sharma", "Aarav (8th)", "Sat, 12 Dec 2026", "5:00 PM – 6:00 PM"],
    buttons: [
      { sequence: 0, name: "Yes, I can", button_type: "quick_reply" },
      { sequence: 1, name: "Need another time", button_type: "quick_reply" },
    ],
  },
  {
    name: "Demo Time Confirmed",
    template_name: PARENT_CONFIRMED_TEMPLATE,
    body: parentConfirmedMessage({ parentName: "{{1}}", tutorName: "{{2}}", pick: { dateLabel: "{{3}}", slotLabel: "{{4}}" } }),
    demo: ["Priya Sharma", "Ravi Kumar", "Sat, 12 Dec 2026", "5:00 PM – 6:00 PM"],
    buttons: [],
  },
];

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

let partnerModel = null, account = null;

for (const spec of SPECS) {
  let existing = await find(spec.template_name);
  if (!existing && CREATE) {
    partnerModel ||= (await call("ir.model", "search_read", [[["model", "=", "res.partner"]]], { fields: ["id"] }))[0];
    account ||= (await call("whatsapp.account", "search_read", [[]], { fields: ["id"], limit: 1 }))[0];
    if (!account) throw new Error("No WhatsApp account in Odoo");
    const id = await call("whatsapp.template", "create", [{
      name: spec.name, template_name: spec.template_name, lang_code: "en", template_type: "utility",
      wa_account_id: account.id, model_id: partnerModel.id, phone_field: "phone",
      body: spec.body, footer_text: "Saraswati Tutorials",
      button_ids: spec.buttons.map((b) => [0, 0, b]),
    }]);
    // Body variables are free text, filled by the code; example values for Meta's review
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
    console.log(`${spec.template_name}: does not exist yet (run with --create)`);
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
