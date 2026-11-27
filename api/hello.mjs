const defaultEndpoint = 'https://useppo.uspaceconsulting.it/api/istanze/cassetto/zona';
const zones = [
  'LIPROT244_RISERVA NATURALE REGIONALE MONTE MARIO',
  'LIP212_LI P212 - ROMA (REGINA COELI)',
];

function escapeHtml(value) {
  return value.replace(/[&<>]/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[character]);
}

function page(status, message) {
  return new Response(`<!doctype html>
<html lang="it">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Hello USEPPO</title>
<style>
  body { font: 1rem/1.5 system-ui, sans-serif; max-width: 48rem; margin: 3rem auto; padding: 0 1rem; }
  pre { background: #f1f4f8; padding: 1rem; white-space: pre-wrap; overflow-wrap: anywhere; }
</style>
<main>
  <h1>Hello USEPPO</h1>
  <p>Ricerca dei cassetti per zona tramite una POST eseguita lato server.</p>
  <ul>${zones.map(zone => `<li>${escapeHtml(zone)}</li>`).join('')}</ul>
  <pre>${escapeHtml(message)}</pre>
</main>
</html>`, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}

export async function GET() {
  const endpoint = process.env.USEPPO_PUBLIC_URL || defaultEndpoint;

  try {
    const url = new URL(endpoint);
    if (url.protocol !== 'https:' || url.username || url.password) {
      return page(503, 'USEPPO_PUBLIC_URL deve essere un URL HTTPS senza credenziali.');
    }

    const payload = { zone_names: zones, step: 1 };
    const upstream = await fetch(url, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: AbortSignal.timeout(5000),
    });
    if (!upstream.ok) {
      return page(502, `Il backend ha risposto con HTTP ${upstream.status}.\n\nJSON inviato\n${JSON.stringify(payload, null, 2)}`);
    }

    const data = await upstream.json();
    return page(200, JSON.stringify(data, null, 2));
  } catch (error) {
    if (error.name === 'TimeoutError') return page(504, 'Il backend non ha risposto entro 5 secondi.');
    return page(502, 'Backend irraggiungibile, URL non valido o risposta non JSON.');
  }
}
