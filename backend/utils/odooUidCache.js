// Logs in to Odoo once and reuses the user ID, instead of logging in before
// every call. Each Odoo login writes a login record (res.users.log) and runs
// a slow password check on the Odoo server; logging in per call made about
// 3,500 of them a day. The user ID never changes, and every later call still
// sends the password, so reusing it is safe.
//
// A refused login or an error is never kept: the next call tries again.
// Calls made while a login is under way share that one login.

const DEFAULT_TTL_MS = 12 * 60 * 60 * 1000; // log in again twice a day at most

/**
 * @param {() => Promise<any>} login  sends the real Odoo "authenticate" call
 * @param {{ ttlMs?: number, now?: () => number }} [opts]
 * @returns {{ get: () => Promise<any>, clear: () => void }}
 *   get() returns what login() returned (the user ID, or a falsy value if
 *   Odoo refused), so callers keep their own checks unchanged.
 */
export function makeOdooUidCache(login, { ttlMs = DEFAULT_TTL_MS, now = Date.now } = {}) {
  let uid = null;
  let gotAt = 0;
  let pending = null;

  const clear = () => { uid = null; gotAt = 0; pending = null; };

  const get = async () => {
    if (uid && now() - gotAt < ttlMs) return uid;
    if (pending) return pending;
    const attempt = (async () => {
      try {
        const result = await login();
        if (pending === attempt) {
          if (typeof result === "number" && result > 0) { uid = result; gotAt = now(); }
          else { uid = null; gotAt = 0; }
        }
        return result;
      } finally {
        if (pending === attempt) pending = null;
      }
    })();
    pending = attempt;
    return attempt;
  };

  return { get, clear };
}
