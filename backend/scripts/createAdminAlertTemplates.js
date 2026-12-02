/**
 * Creates the two admin alert WhatsApp templates in Odoo (res.partner, all
 * variables free text, filled by utils/adminAlerts.js):
 *   admin_feedback_issue_alert  someone reported an issue with the feedback button
 *                               → FEEDBACK_ALERT_WHATSAPP (default 917980775104)
 *   admin_parent_draft_alert    a parent left the enquiry form on step 3 → ADMIN_WHATSAPP (old)
 *   admin_parent_draft_alert_v2 a parent left on step 1, 2 or 3, and which → ADMIN_WHATSAPP
 *
 *   cd backend
 *   node scripts/createAdminAlertTemplates.js            show what exists, change nothing
 *   node scripts/createAdminAlertTemplates.js --create   create missing ones as drafts
 *   node scripts/createAdminAlertTemplates.js --submit   submit drafts to Meta for approval
 *
 * A template that already exists is never changed.
 */
import dotenv from "dotenv";
dotenv.config();

const clean = (v) => String(v || "").trim().replace(/^['"]|['"]$/g, "");
const URL_ = clean(process.env.ODOO_JSONRPC_URL) || `${clean(process.env.ODOO_COMMUNITY_URL || process.env.ODOO_URL)}/jsonrpc`;
const DB = clean(process.env.ODOO_DB), USER = clean(process.env.ODOO_USERNAME), PASS = clean(process.env.ODOO_PASSWORD);
const CREATE = process.argv.includes("--create");
const SUBMIT = process.argv.includes("--submit");

// Keep in step with buildFeedbackAlert / buildDraftAlert ({{1}}–{{6}} order)
export const TEMPLATES = [
  {
    name: "Admin Feedback Issue Alert",
    template_name: "admin_feedback_issue_alert",
    header_text: "New Issue Reported",
    body:
      "A new issue has been reported on the Saraswati Tutorials website.\n\n" +
      "*Form:* {{1}}\n" +
      "*Issue type:* {{2}}\n" +
      "*Name:* {{3}}\n" +
      "*Phone:* {{4}}\n" +
      "*Step:* {{5}}\n\n" +
      "*Issue:* {{6}}\n\n" +
      "Please check it in the admin panel under Feedback and follow up.",
    footer_text: "Saraswati Tutorials · Website Alerts",
    demo: ["Parent enquiry form", "Upload problem", "Sunita Sharma", "9876543210", "Step 2", "The photo upload keeps failing on my phone"],
  },
  {
    name: "Admin Parent Draft Alert",
    template_name: "admin_parent_draft_alert",
    header_text: "Incomplete Enquiry Form",
    body:
      "A parent reached the last step (step 3) of the enquiry form but left without submitting.\n\n" +
      "*Parent:* {{1}}\n" +
      "*Phone:* {{2}}\n" +
      "*Student:* {{3}}\n" +
      "*Location:* {{4}}\n" +
      "*Mode / plan:* {{5}}\n" +
      "*Last active:* {{6}}\n\n" +
      "Please call the parent and help them complete the enquiry.",
    footer_text: "Saraswati Tutorials · Website Alerts",
    demo: ["Rahul Mehta", "9876543210", "Anya (Class 7, CBSE: Maths)", "Whitefield, 560066", "Home Tuition, Monthly, ₹6000/month", "2 Dec, 4:30 pm"],
  },
  {
    // Replaces admin_parent_draft_alert: any step, and says which one
    name: "Admin Parent Draft Alert v2",
    template_name: "admin_parent_draft_alert_v2",
    header_text: "Incomplete Enquiry Form",
    body:
      "A parent started the enquiry form but left without submitting.\n\n" +
      "*Left on:* {{1}}\n" +
      "*Parent:* {{2}}\n" +
      "*Phone:* {{3}}\n" +
      "*Student:* {{4}}\n" +
      "*Location:* {{5}}\n" +
      "*Last active:* {{6}}\n\n" +
      "Please call the parent and help them complete the enquiry.",
    footer_text: "Saraswati Tutorials · Website Alerts",
    demo: ["Step 2 of 3 - Student Details", "Rahul Mehta", "9876543210", "Anya (Class 7, CBSE: Maths)", "Whitefield, 560066", "2 Dec, 4:30 pm"],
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

const find = async (t) => (await call("whatsapp.template", "search_read",
  [[["template_name", "=", t.template_name]]], { fields: ["id", "status"], context: { active_test: false } }))[0];

const [partnerModel] = await call("ir.model", "search_read", [[["model", "=", "res.partner"]]], { fields: ["id"] });
const [account] = await call("whatsapp.account", "search_read", [[]], { fields: ["id"], limit: 1 });

for (const spec of TEMPLATES) {
  console.log(`\n== ${spec.template_name}`);
  let existing = await find(spec);
  if (!existing && CREATE) {
    const id = await call("whatsapp.template", "create", [{
      name: spec.name, template_name: spec.template_name, lang_code: "en", template_type: "utility",
      wa_account_id: account.id, model_id: partnerModel.id, phone_field: "phone",
      header_type: "text", header_text: spec.header_text, body: spec.body, footer_text: spec.footer_text,
    }]);
    const vars = await call("whatsapp.template.variable", "search_read",
      [[["wa_template_id", "=", id], ["line_type", "=", "body"]]], { fields: ["id", "name"] });
    for (const v of vars) {
      const n = Number(/\d+/.exec(v.name)?.[0]);
      await call("whatsapp.template.variable", "write", [[v.id], { field_type: "free_text", demo_value: spec.demo[n - 1] }]);
    }
    console.log(`  created #${id} with example values`);
    existing = await find(spec);
  }
  if (!existing) { console.log("  does not exist (run with --create)"); continue; }
  console.log(`  #${existing.id} status=${existing.status}`);

  if (SUBMIT) {
    if (existing.status !== "draft") { console.log(`  not submitted: status is ${existing.status}`); continue; }
    await call("whatsapp.template", "button_submit_template", [[existing.id]]);
    const after = await find(spec);
    console.log(`  submitted to Meta → ${after.status}`);
  }
}
