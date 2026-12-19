function fail(name) {
  throw new Error(`Invalid configuration for ${name}`);
}

function url(value, name, protocols) {
  let parsed;
  try { parsed = new URL(value); } catch { fail(name); }
  if (!protocols.includes(parsed.protocol) || (!parsed.hostname && parsed.protocol !== 'mailto:')) fail(name);
  return parsed;
}

export function loadConfig(env = process.env) {
  const port = Number(env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) fail('PORT');
  const databaseUrl = url(env.DATABASE_URL, 'DATABASE_URL', ['postgres:', 'postgresql:']).href;
  const origins = [...new Set((env.TRUSTED_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean))];
  for (const origin of origins) {
    if (url(origin, 'TRUSTED_ORIGINS', ['https:', 'http:']).origin !== origin) fail('TRUSTED_ORIGINS');
  }
  const clerk = env.CLERK_PUBLISHABLE_KEY && env.CLERK_SECRET_KEY && origins.length ? {
    publishableKey: env.CLERK_PUBLISHABLE_KEY,
    secretKey: env.CLERK_SECRET_KEY,
    authorizedParties: origins,
  } : null;
  if (env.CLERK_PUBLISHABLE_KEY && !/^pk_(test|live)_[A-Za-z0-9_+/=-]+$/.test(env.CLERK_PUBLISHABLE_KEY)) {
    fail('CLERK_PUBLISHABLE_KEY');
  }
  if (env.CLERK_SECRET_KEY && !/^sk_(test|live)_[A-Za-z0-9_+/=-]+$/.test(env.CLERK_SECRET_KEY)) {
    fail('CLERK_SECRET_KEY');
  }
  if (clerk && clerk.publishableKey.split('_')[1] !== clerk.secretKey.split('_')[1]) fail('Clerk key environment');

  const gdgUrl = env.GDG_MEMBERSHIP_URL && url(env.GDG_MEMBERSHIP_URL, 'GDG_MEMBERSHIP_URL', ['https:', 'http:']);
  if (gdgUrl && (gdgUrl.username || gdgUrl.password || gdgUrl.hash ||
    (gdgUrl.protocol === 'http:' && !['localhost', '127.0.0.1', '[::1]'].includes(gdgUrl.hostname)))) {
    fail('GDG_MEMBERSHIP_URL');
  }
  const membership = gdgUrl && env.GDG_MEMBERSHIP_TOKEN ? {
    url: gdgUrl.href, token: env.GDG_MEMBERSHIP_TOKEN,
  } : null;
  const launchDate = env.TIMERO_LAUNCH_DATE || null;
  if (launchDate && !isCalendarDate(launchDate)) fail('TIMERO_LAUNCH_DATE');

  const { PUSH_VAPID_SUBJECT: subject, PUSH_VAPID_PUBLIC_KEY: publicKey, PUSH_VAPID_PRIVATE_KEY: privateKey } = env;
  let push = null;
  if (subject || publicKey || privateKey) {
    if (!subject || !publicKey || !privateKey) fail('PUSH_VAPID_*');
    url(subject, 'PUSH_VAPID_SUBJECT', ['https:', 'mailto:']);
    push = { subject, publicKey, privateKey };
  }
  return { port, host: env.HOST || '127.0.0.1', databaseUrl, origins, clerk, membership, launchDate, push };
}

export function isCalendarDate(value) {
  if (!/^(?!0000)\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value);
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
