/**
 * One-time setup for the demo time calendar inside WhatsApp (utils/demoFlow.js).
 * Run the steps in order. Each one is safe to run again.
 *
 *   cd backend
 *   node scripts/setupDemoFlow.js                    what is set up so far (changes nothing)
 *   node scripts/setupDemoFlow.js --keys             1. make the endpoint's key pair (outside the repo)
 *   node scripts/setupDemoFlow.js --upload-key       2. give Meta the public key, for META_PHONE_NUMBER_ID
 *   node scripts/setupDemoFlow.js --create-flow      3. create the Flow (or update its screens)
 *   node scripts/setupDemoFlow.js --publish          4. publish it: the backend must be deployed first,
 *                                                       because Meta checks the endpoint
 *   node scripts/setupDemoFlow.js --create-template  5. the template with the "Pick demo time" Flow button
 *
 * Then, on the server: DEMO_TIME_CHANNEL=flow. Until then Panel 2 keeps
 * sending the Odoo link template.
 *
 * Needs META_WHATSAPP_TOKEN, META_WABA_ID, META_PHONE_NUMBER_ID (and, from
 * step 2, META_FLOW_PRIVATE_KEY) in backend/.env. Optional: META_APP_ID to
 * connect the Flow to your Meta app, BACKEND_PUBLIC_URL (default the Render
 * backend). Tokens and keys are never printed, except the new private key in
 * step 1, which you paste into .env and Render yourself.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();
const flow = await import("../utils/demoFlow.js");
const { graph, flowEnv, flowMissing, FLOW_NAME, DEMO_FLOW_TEMPLATE, FIRST_SCREEN, BACKEND_URL, ENDPOINT_PATH } = flow;

const arg = (name) => process.argv.includes(name);
const e = flowEnv();
const endpoint = BACKEND_URL + ENDPOINT_PATH;

function need(...names) {
  const missing = names.filter((n) => !process.env[n] && !(n === "META_WHATSAPP_TOKEN" && process.env.META_ACCESS_TOKEN));
  if (missing.length) {
    console.error(`Add ${missing.join(", ")} to backend/.env first.`);
    process.exit(1);
  }
}

async function findFlow() {
  const r = await graph("GET", `${e.wabaId}/flows`, { query: { fields: "id,name,status,validation_errors,endpoint_uri", limit: "100" } });
  return (r.data || []).find((f) => f.name === FLOW_NAME) || null;
}

async function uploadJson(flowId) {
  const form = new FormData();
  form.append("file", new Blob([JSON.stringify(flow.flowJson(), null, 2)], { type: "application/json" }), "flow.json");
  form.append("name", "flow.json");
  form.append("asset_type", "FLOW_JSON");
  const r = await graph("POST", `${flowId}/assets`, { form });
  const errs = r.validation_errors || [];
  if (errs.length) {
    console.log("Meta found problems in the Flow screens:");
    for (const v of errs) console.log(`  - ${v.error_type || ""} ${v.message || JSON.stringify(v)}`);
  } else {
    console.log("Flow screens uploaded, no problems found.");
  }
}

async function templateStatus() {
  return flow.flowTemplateStatus().catch((err) => `error: ${err.message}`);
}

if (arg("--keys")) {
  const dir = path.join(os.homedir(), ".saraswati-demo-flow");
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "private.pem");
  if (fs.existsSync(file)) {
    console.log(`A key already exists at ${file}. Delete it yourself first if you really want a new one.`);
    process.exit(1);
  }
  const { privateKey, publicKey } = crypto.generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
  fs.writeFileSync(file, privateKey, { mode: 0o600 });
  fs.writeFileSync(path.join(dir, "public.pem"), publicKey);
  console.log(`Saved the key pair in ${dir} (not in the repo).\n`);
  console.log("Add this line to backend/.env AND to the backend's environment on Render:\n");
  console.log(`META_FLOW_PRIVATE_KEY=${Buffer.from(privateKey).toString("base64")}\n`);
  console.log("Then run: node scripts/setupDemoFlow.js --upload-key");
  process.exit(0);
}

need("META_WHATSAPP_TOKEN", "META_WABA_ID", "META_PHONE_NUMBER_ID");

if (arg("--upload-key")) {
  need("META_FLOW_PRIVATE_KEY");
  const form = new URLSearchParams({ business_public_key: flow.publicKeyPem() });
  await graph("POST", `${e.phoneId}/whatsapp_business_encryption`, { form });
  console.log("Public key uploaded to Meta for this number.");
} else if (arg("--create-flow")) {
  let f = await findFlow();
  if (!f) {
    const r = await graph("POST", `${e.wabaId}/flows`, {
      body: { name: FLOW_NAME, categories: ["APPOINTMENT_BOOKING"], endpoint_uri: endpoint },
    });
    f = { id: r.id };
    console.log(`Created the Flow "${FLOW_NAME}" (${f.id}), endpoint ${endpoint}.`);
  } else {
    console.log(`The Flow "${FLOW_NAME}" exists (${f.id}, ${f.status}).`);
    if (f.status !== "DRAFT") {
      console.log("It is already published, so its screens cannot change. Nothing done.");
      process.exit(0);
    }
    await graph("POST", f.id, { body: { endpoint_uri: endpoint } });
  }
  if (process.env.META_APP_ID) {
    await graph("POST", f.id, { body: { application_id: process.env.META_APP_ID } })
      .then(() => console.log("Connected to the Meta app."))
      .catch((err) => console.log(`Could not connect the Meta app: ${err.message}`));
  }
  await uploadJson(f.id);
  console.log("\nNext: deploy the backend, then run --publish.");
} else if (arg("--publish")) {
  const f = await findFlow();
  if (!f) { console.error("No Flow yet. Run --create-flow first."); process.exit(1); }
  if (f.status === "PUBLISHED") { console.log("Already published."); process.exit(0); }
  const health = await graph("GET", f.id, { query: { fields: "health_status" } }).catch(() => null);
  if (health?.health_status) console.log("Meta's endpoint check:", JSON.stringify(health.health_status));
  await graph("POST", `${f.id}/publish`);
  console.log("Published. Next: --create-template.");
} else if (arg("--create-template")) {
  const f = await findFlow();
  if (!f) { console.error("No Flow yet. Run --create-flow first."); process.exit(1); }
  const status = await templateStatus();
  if (status && !status.startsWith("error")) {
    console.log(`The template ${DEMO_FLOW_TEMPLATE} already exists (${status}). Nothing done.`);
    process.exit(0);
  }
  const r = await graph("POST", `${e.wabaId}/message_templates`, {
    body: {
      name: DEMO_FLOW_TEMPLATE,
      language: "en",
      category: "UTILITY",
      components: [
        { type: "BODY", text: flow.flowTemplateBody(), example: { body_text: [["Priya Sharma", "Ravi Kumar", "Aarav"]] } },
        { type: "BUTTONS", buttons: [{ type: "FLOW", text: "Pick demo time", flow_id: f.id, navigate_screen: FIRST_SCREEN, flow_action: "data_exchange" }] },
      ],
    },
  });
  console.log(`Template ${DEMO_FLOW_TEMPLATE} submitted to Meta: ${r.status || "PENDING"}.`);
  console.log("Once it is APPROVED, set DEMO_TIME_CHANNEL=flow on Render.");
} else {
  console.log("Demo time calendar (WhatsApp Flow) setup\n");
  const missing = flowMissing(e);
  console.log(`Server settings:  ${missing.length ? `missing ${missing.join(", ")}` : "all set"}`);
  console.log(`Endpoint:         ${endpoint}`);
  const key = await graph("GET", `${e.phoneId}/whatsapp_business_encryption`).catch((err) => ({ error: err.message }));
  console.log(`Public key:       ${key.error ? `could not check (${key.error})` : key.business_public_key_signature_status || "not uploaded"}`);
  const f = await findFlow().catch((err) => ({ error: err.message }));
  console.log(`Flow:             ${f?.error ? `could not check (${f.error})` : f ? `${f.id}, ${f.status}${f.validation_errors?.length ? `, ${f.validation_errors.length} problem(s)` : ""}` : "not created"}`);
  console.log(`Template:         ${DEMO_FLOW_TEMPLATE}: ${(await templateStatus()) || "not created"}`);
  console.log(`DEMO_TIME_CHANNEL ${e.channel === "flow" ? "flow (calendar inside WhatsApp)" : "not flow: Panel 2 sends the Odoo link template"}`);
}
