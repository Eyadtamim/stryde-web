const TTL_MS = 15 * 60 * 1000;
const codes = new Map();

function issueCode(email) {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  codes.set(email, { code, expiresAt: Date.now() + TTL_MS });
  return code;
}

function consumeCode(email, code) {
  const entry = codes.get(email);
  if (!entry) return false;
  if (entry.expiresAt < Date.now()) {
    codes.delete(email);
    return false;
  }
  if (entry.code !== String(code || '').trim()) return false;
  codes.delete(email);
  return true;
}

module.exports = { issueCode, consumeCode };
