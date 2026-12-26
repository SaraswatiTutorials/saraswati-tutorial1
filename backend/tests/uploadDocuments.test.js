// Tutor documents are accepted as PDF only; the profile photo stays an image.
// Cloudinary is a stand-in: nothing leaves this process.
import { test, mock } from "node:test";
import assert from "node:assert/strict";
import express from "express";

const stored = [];
mock.module("cloudinary", { namedExports: { v2: { config() {}, uploader: { upload: async (data) => {
  stored.push(data.slice(5, data.indexOf(";")));
  return { secure_url: `https://res.cloudinary.test/${stored.length}` };
} } } } });
const { default: router } = await import("../routes/uploadRoutes.js");

const PDF = Buffer.from("%PDF-1.4 test");
const IMAGE = Buffer.from("picture");

test("PDF documents and an image profile photo are stored; image documents are refused", async (t) => {
  const server = express().use("/api/upload", router).listen(0);
  t.after(() => server.close());
  const send = async (...files) => {
    const form = new FormData();
    for (const [name, data, type] of files) form.append(name, new Blob([data], { type }), "file");
    const res = await fetch(`http://127.0.0.1:${server.address().port}/api/upload`, { method: "POST", body: form });
    return { status: res.status, body: await res.json() };
  };

  const ok = await send(["idProof", PDF, "application/pdf"], ["expCert", PDF, "application/pdf"], ["otherDoc", PDF, "application/pdf"], ["photo", IMAGE, "image/png"]);
  assert.equal(ok.status, 200);
  assert.deepEqual(stored.splice(0), ["application/pdf", "application/pdf", "application/pdf", "image/png"]);

  for (const [name, label] of [["idProof", "ID proof"], ["expCert", "Education certificate"], ["otherDoc", "Resume"]]) {
    for (const [data, type] of [[IMAGE, "image/jpeg"], [IMAGE, "image/png"], [IMAGE, "application/pdf"]]) { // the last: an image renamed to .pdf
      const res = await send(["photo", IMAGE, "image/png"], [name, data, type]);
      assert.equal(res.status, 400);
      assert.equal(res.body.message, `${label} must be a PDF file. Images are not accepted.`);
    }
  }
  const pdfPhoto = await send(["photo", PDF, "application/pdf"]);
  assert.equal(pdfPhoto.status, 400);
  assert.equal(pdfPhoto.body.message, "Profile photo must be a JPG or PNG image.");
  const big = await send(["idProof", Buffer.alloc(9 * 1024 * 1024), "application/pdf"]);
  assert.match(big.body.message, /under 8MB/);
  assert.deepEqual(stored, [], "nothing refused was stored");
});
