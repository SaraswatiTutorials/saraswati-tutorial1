// Panel 2's Chats page: Odoo's WhatsApp messages turned into plain chat text.
// Odoo is replaced by a fake; nothing here reaches it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyToText, phoneKey, readChat, toChatMessage } from "../utils/odooChat.js";

test("template HTML becomes WhatsApp text: lines kept, bold as *x*, entities decoded", () => {
  const html = "<p>Hello <b>Parent,</b></p><p>Here are your details:</p><p>• Grade(s): <b>1-5 CBSE</b><br>• Subject(s): <strong>Maths &amp; Science</strong></p>";
  assert.equal(bodyToText(html), "Hello *Parent,*\nHere are your details:\n• Grade(s): *1-5 CBSE*\n• Subject(s): *Maths & Science*");
});

test("no HTML survives, so the page can escape the text safely", () => {
  const text = bodyToText('<p>hi <script>alert(1)</script><img src=x onerror=alert(2)> &lt;b&gt;</p>');
  assert.ok(!/<script|<img/i.test(text));
  assert.equal(text, "hi alert(1) <b>");
  assert.equal(bodyToText("&#128077; ok &#xZZ; &bogus;"), "👍 ok &#xZZ; &bogus;");
  assert.equal(bodyToText(null), "");
});

test("phone numbers match on the last ten digits", () => {
  assert.equal(phoneKey("+91 81978 96915"), "8197896915");
  assert.equal(phoneKey("918197896915"), "8197896915");
  assert.equal(phoneKey("12345"), "");
});

test("an Odoo row becomes a chat message, with UTC time and direction", () => {
  const m = toChatMessage({ id: 7, body: "<p>Filled My Requirement</p>", message_type: "inbound", state: "received",
    create_date: "2026-12-03 13:56:55", wa_template_id: false, failure_reason: false });
  assert.deepEqual(m, { id: 7, dir: "in", text: "Filled My Requirement", state: "received", at: "2026-12-03T13:56:55.000Z", template: "", failure: "" });
  assert.equal(toChatMessage({ id: 8, message_type: "outbound", wa_template_id: [33, "Re-Confirmation [Saraswati Tutorials]"] }).template,
    "Re-Confirmation [Saraswati Tutorials]");
});

test("readChat asks Odoo read-only for that number and returns oldest first", async () => {
  const asked = [];
  const call = async (uid, model, method, args, kw) => {
    asked.push({ uid, model, method, args, kw });
    return [{ id: 2, body: "<p>b</p>", message_type: "inbound" }, { id: 1, body: "<p>a</p>", message_type: "outbound" }];
  };
  const msgs = await readChat("+91 81978 96915", { uid: 5, call });
  assert.deepEqual(msgs.map((m) => m.text), ["a", "b"]);
  assert.equal(asked[0].method, "search_read");
  assert.deepEqual(asked[0].args, [[["mobile_number", "like", "8197896915"]]]);
  assert.equal(asked[0].kw.order, "id desc");
  assert.deepEqual(await readChat("", { uid: 5, call }), []);
  assert.equal(asked.length, 1);
});
