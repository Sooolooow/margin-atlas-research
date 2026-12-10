import { isAuthorizedCron, getServiceStatus, runResearch } from './research.js';
import { FIRST_TREASURY_DATE, getTreasuryObservation, isCalendarDate, treasuryCutoff } from './treasury.js';

function json(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store', ...headers } });
}

function onlyGet(request) {
  return request.method === 'GET' ? null : json({ error: 'This endpoint requires GET.' }, 405, { Allow: 'GET' });
}

export async function treasuryEndpoint(request) {
  const methodError = onlyGet(request);
  if (methodError) return methodError;

  const [requestedDate, ...extraDates] = new URL(request.url).searchParams.getAll('date');
  if (extraDates.length || !isCalendarDate(requestedDate)) {
    return json({ error: 'Supply one valid date in YYYY-MM-DD format.' }, 400);
  }

  const cutoff = treasuryCutoff();
  if (requestedDate > cutoff || requestedDate < FIRST_TREASURY_DATE) {
    return json({ error: `Treasury refresh dates must be between ${FIRST_TREASURY_DATE} and ${cutoff}.` }, 422);
  }

  const signal = AbortSignal.timeout(8000);
  try {
    const observation = await getTreasuryObservation(requestedDate, signal);
    return observation ? json(observation) : json({ error: 'No complete Treasury observation is available on or before the requested date.' }, 404);
  } catch {
    if (signal.aborted) return json({ error: 'The Treasury feed did not respond before the timeout.' }, 504);
    return json({ error: 'The Treasury feed could not be retrieved or read.' }, 502);
  }
}

export function healthEndpoint(request) {
  return onlyGet(request) ?? json({ ...getServiceStatus(), status: 'ok' });
}

export async function researchEndpoint(request) {
  const methodError = onlyGet(request);
  if (methodError) return methodError;
  if (new URL(request.url).search) return json({ error: 'This endpoint takes no query parameters.' }, 400);

  const report = await runResearch('on-demand');
  const headers = report.status === 'completed' ? { 'Vercel-CDN-Cache-Control': 'public, s-maxage=900' } : {};
  return json(report, 200, headers);
}

export async function cronEndpoint(request) {
  const methodError = onlyGet(request);
  if (methodError) return methodError;
  if (!isAuthorizedCron(request.headers.get('authorization'))) return json({ error: 'Unauthorized.' }, 401);
  if (new URL(request.url).search) return json({ error: 'This endpoint takes no query parameters.' }, 400);

  const report = await runResearch('authenticated-cron-request');
  console.info(JSON.stringify({ event: 'atlas.research.cron', ...report }));
  return json(report, report.status === 'completed' ? 200 : 502);
}
