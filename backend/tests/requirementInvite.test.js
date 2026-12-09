import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildRequirementTemplateVars,
  buildRequirementTemplateVarsV3,
  buildRequirementTemplateVarsV7,
  chooseRequirementTemplate,
  tutorPreferenceText,
} from "../utils/whatsappService.js";
import { classifyReply } from "../utils/tutorReplyScheduler.js";

const lead = {
  requirementId: "REQ-00999",
  parentName: "Test Parent",
  area: "Jayanagar",
  city: "Bengaluru",
  pincode: "560041",
  preferredTime: "5-7 PM",
  sessionsPerWeek: 3,
  monthlyFees: 4000,
};
const ward = { classGrade: "8", curriculum: "CBSE", subjectsNeeded: ["Maths", "Science"] };

test("invite values are in the v6 / v4 {{1}}–{{9}} order", () => {
  const vars = buildRequirementTemplateVars("Test Tutor", lead, ward);
  assert.deepEqual(Object.keys(vars), Array.from({ length: 9 }, (_, i) => `free_text_${i + 1}`));
  assert.deepEqual(Object.values(vars), [
    "Test Tutor",                     // {{1}}
    "₹4000/month",                    // {{2}} monthly fee
    "8th (CBSE)",                     // {{3}} class as an ordinal (board)
    "Maths, Science",                 // {{4}}
    "Jayanagar, Bengaluru, 560041",   // {{5}}
    "5-7 PM",                         // {{6}}
    "3",                              // {{7}} classes per week
    "REQ-00999",                      // {{8}} reference ID
    "Test Parent",                    // {{9}} parent name
  ]);
});

test("v7 has the same nine values, then {{10}}: the parent's language and teaching style", () => {
  const picked = { ...ward, specialNeeds: "Kannada speaking, Exam focused, Patient" };
  const vars = buildRequirementTemplateVarsV7("Test Tutor", lead, picked);
  assert.deepEqual(Object.keys(vars), Array.from({ length: 10 }, (_, i) => `free_text_${i + 1}`));
  assert.deepEqual(Object.values(vars).slice(0, 9), Object.values(buildRequirementTemplateVars("Test Tutor", lead, picked)));
  assert.equal(vars.free_text_10, "Kannada Speaking, Exam focused, Patient");
});

test("{{10}} sends only the picks, never the parent's own note", () => {
  const text = (specialNeeds) => tutorPreferenceText({ specialNeeds });
  // Like Odoo's sample value: "Malayalam Speaking, Friendly"
  assert.equal(text("Malayalam speaking, Friendly"), "Malayalam Speaking, Friendly");
  assert.equal(text("Hindi speaking"), "Hindi Speaking");
  assert.equal(text("Friendly, Good with young kids"), "Friendly, Good with young kids");
  // The language always comes first
  assert.equal(text("Patient, Tamil speaking"), "Tamil Speaking, Patient");
  // Older enquiries could pick several languages
  assert.equal(text("Telugu speaking, Kannada speaking, Strict"), "Telugu Speaking, Kannada Speaking, Strict");
  // The typed note is left out (it has held phone numbers)
  assert.equal(text("Hindi speaking, Patient, call me on 9000000000"), "Hindi Speaking, Patient");
  assert.equal(text("Kannada speaking, Friendly, Makes learning easy,interesting n fun"), "Kannada Speaking, Friendly");
  assert.equal(text("Polite patience and kannada and english speaking tutuor"), "No preference");
});

test("{{10}} is never empty", () => {
  assert.equal(tutorPreferenceText({}), "No preference");
  assert.equal(tutorPreferenceText({ specialNeeds: "" }), "No preference");
  assert.equal(tutorPreferenceText(undefined), "No preference");
  assert.equal(buildRequirementTemplateVarsV7("", {}, {}).free_text_10, "No preference");
});

test("no value is ever empty (Meta rejects empty values)", () => {
  const vars = buildRequirementTemplateVars("", {}, {});
  for (const [k, v] of Object.entries(vars)) assert.ok(String(v).trim(), `${k} is empty`);
  assert.equal(vars.free_text_3, "N/A"); // no grade, no board, no empty "( )"
  assert.equal(vars.free_text_2, "Negotiable");
  assert.equal(vars.free_text_9, "N/A");
});

test("grade without a board has no brackets", () => {
  const vars = buildRequirementTemplateVars("T", lead, { ...ward, curriculum: "" });
  assert.equal(vars.free_text_3, "8th");
});

test("v3 values keep v3's old order (used until v4 is approved)", () => {
  assert.deepEqual(Object.values(buildRequirementTemplateVarsV3("Test Tutor", lead, ward)), [
    "Test Tutor", "Class 8", "CBSE", "Maths, Science", "Jayanagar, Bengaluru, 560041",
    "5-7 PM", "3", "₹4000/month", "REQ-00999",
  ]);
});

// The approval check is faked: these tests never call Odoo or WhatsApp.
function withTemplateEnv(value, fn) {
  const saved = process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME;
  if (value === undefined) delete process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME;
  else process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME = value;
  return fn().finally(() => {
    if (saved === undefined) delete process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME;
    else process.env.WHATSAPP_REQUIREMENT_TEMPLATE_NAME = saved;
  });
}

test("all approved: invites use v7 (the Utility copy of v6) with its ten values", () =>
  withTemplateEnv(undefined, async () => {
    const c = await chooseRequirementTemplate({ isApproved: async () => true });
    assert.equal(c.templateName, "tutor_broadcast_v7");
    assert.equal(c.buildVars, buildRequirementTemplateVarsV7);
  }));

test("v7 still pending at Meta: v6 is used, same nine-value order", () =>
  withTemplateEnv(undefined, async () => {
    const c = await chooseRequirementTemplate({ isApproved: async (n) => n !== "tutor_broadcast_v7" });
    assert.equal(c.templateName, "tutor_broadcast_v6");
    assert.equal(c.buildVars, buildRequirementTemplateVars);
  }));

test("v7 and v6 not approved: v4, same nine-value order", () =>
  withTemplateEnv(undefined, async () => {
    const asked = [];
    const c = await chooseRequirementTemplate({ isApproved: async (n) => { asked.push(n); return n === "tutor_broadcast_v4"; } });
    assert.deepEqual(asked, ["tutor_broadcast_v7", "tutor_broadcast_v6", "tutor_broadcast_v4"]);
    assert.equal(c.templateName, "tutor_broadcast_v4");
    assert.equal(c.buildVars, buildRequirementTemplateVars);
  }));

test("only v3 approved: v3 with v3's own values", () =>
  withTemplateEnv(undefined, async () => {
    const c = await chooseRequirementTemplate({ isApproved: async (n) => n === "tutor_requirement_v3" });
    assert.equal(c.templateName, "tutor_requirement_v3");
    assert.equal(c.buildVars, buildRequirementTemplateVarsV3);
  }));

test("Odoo check failing for v7 falls through to the next approved one", () =>
  withTemplateEnv(undefined, async () => {
    const c = await chooseRequirementTemplate({ isApproved: async (n) => {
      if (n === "tutor_broadcast_v7") throw new Error("Odoo down");
      return true;
    } });
    assert.equal(c.templateName, "tutor_broadcast_v6");
  }));

test("env still says v3 but v3 is archived (Render today): v7 is used", () =>
  withTemplateEnv("tutor_requirement_v3", async () => {
    const c = await chooseRequirementTemplate({ isApproved: async (n) => n !== "tutor_requirement_v3" });
    assert.equal(c.templateName, "tutor_broadcast_v7");
    assert.equal(c.buildVars, buildRequirementTemplateVarsV7);
  }));

test("none approved: v7 is returned, so the send reports the failure", () =>
  withTemplateEnv(undefined, async () => {
    const c = await chooseRequirementTemplate({ isApproved: async () => false });
    assert.equal(c.templateName, "tutor_broadcast_v7");
  }));

test("the new buttons are read correctly, and the old ones still are", () => {
  assert.equal(classifyReply("Available"), "interested");
  assert.equal(classifyReply("Not Available"), "not_interested");
  assert.equal(classifyReply("not available"), "not_interested");
  assert.equal(classifyReply("Interested"), "interested");
  assert.equal(classifyReply("Not Interested"), "not_interested");
  assert.equal(classifyReply("Unavailable"), "not_interested");
  // tutor_broadcast_v6 buttons (curly and straight apostrophes)
  assert.equal(classifyReply("I’m available"), "interested");
  assert.equal(classifyReply("I'm available"), "interested");
  assert.equal(classifyReply("I’ll pass this time"), "not_interested");
  assert.equal(classifyReply("I'll pass this time"), "not_interested");
  assert.equal(classifyReply("I passed my B.Ed"), "unclear"); // "passed" is not "pass"
});
