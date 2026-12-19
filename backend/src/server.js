import { buildApp } from './app.js';
import { loadConfig } from './config.js';
import { safeDiagnostic } from './http.js';

let app;
try {
  const config = loadConfig();
  app = await buildApp(config);
  await app.listen({ port: config.port, host: config.host });
} catch (error) {
  const configurationError = /^(Invalid configuration for |Invalid PUSH_VAPID_)/.test(error.message);
  console.error(configurationError ? error.message : `Timero could not start (${safeDiagnostic(error) || 'startup error'}).`);
  process.exitCode = 1;
  await app?.close();
}

if (!process.exitCode) {
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.once(signal, async () => {
      try {
        await app.close();
      } catch {
        console.error('Timero shutdown failed.');
        process.exitCode = 1;
      }
    });
  }
}
