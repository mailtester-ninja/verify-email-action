'use strict';

const { appendFileSync } = require('node:fs');
const verdict = new Map([['ok', 'accepted'], ['ko', 'rejected'], ['mb', 'uncertain']]);

// Adapted from the MailTester Ninja Node.js verification example.
async function verify(email, key = 'free', call = fetch) {
  if (!/^[^\s,;<>@]+@[^\s,;<>@]+$/.test(email) || email.length > 254)
    return { status: 'invalid_input' };
  const url = new URL('https://happy.mailtester.ninja/ninja');
  url.searchParams.set('email', email);
  url.searchParams.set('key', key);
  try {
    const res = await call(url, { signal: AbortSignal.timeout(30000), redirect: 'error' });
    if (res.status === 429) return { status: 'rate_limited' };
    if ([401,403].includes(res.status)) return { status: 'configuration_error' };
    if (!res.ok) return { status: 'unavailable' };
    const { code } = await res.json();
    if (code === '--') return { status: 'configuration_error' };
    if (verdict.has(code)) return { code, status: verdict.get(code) };
  } catch {
    // Network errors may include the request URL. Do not copy it to logs.
  }
  return { status: 'unavailable' };
}

async function run(env, call) {
  const result = await verify((env.INPUT_EMAIL || '').trim(), (env.INPUT_KEY || '').trim() || 'free', call);
  appendFileSync(env.GITHUB_OUTPUT, 'status=' + result.status + '\ncode=' + (result.code || '') + '\n');
  return result.code ? 0 : 1;
}

module.exports = { verify, run };
if (require.main === module) {
  run(process.env).then(code => { process.exitCode = code; }).catch(() => {
    console.error('Unable to write the verification result.');
    process.exitCode = 1;
  });
}
