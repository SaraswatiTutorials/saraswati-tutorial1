/**
 * How long an unfinished tutor registration is kept (TutorRegistrationDraft).
 *
 * MongoDB deletes the drafts itself, by an index on `updatedAt`. Changing the
 * number in the model does not change an index that already exists, so this
 * brings the live index in line once at start-up. It never deletes a draft.
 */
import { DRAFT_KEEP_SECONDS } from "../models/TutorRegistrationDraft.js";

const KEYS = { updatedAt: 1 };

/** `coll`: the drafts collection. Returns "missing", "unchanged" or "updated". */
export async function syncDraftExpiry(coll, seconds = DRAFT_KEEP_SECONDS) {
  // No collection yet: Mongoose creates it with the right index
  const indexes = await coll.indexes().catch((err) => { if (err.code === 26) return []; throw err; });
  const index = indexes.find((i) => JSON.stringify(i.key) === JSON.stringify(KEYS));
  if (!index) return "missing";
  if (index.expireAfterSeconds === seconds) return "unchanged";
  try {
    await coll.db.command({ collMod: coll.collectionName, index: { keyPattern: KEYS, expireAfterSeconds: seconds } });
  } catch (err) {
    if (err.code !== 13) throw err;
    // This database user may not change an index, only drop and create one
    await coll.dropIndex(index.name);
    await coll.createIndex(KEYS, { expireAfterSeconds: seconds });
  }
  return "updated";
}
