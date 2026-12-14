import 'dotenv/config';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createApp } from './app.js';

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL || !process.env.TAVILY_API_KEY) {
  throw new Error('Set GEMINI_API_KEY, GEMINI_MODEL and TAVILY_API_KEY in .env before running live tests.');
}
const cases = JSON.parse(await readFile(new URL('./requests.json', import.meta.url), 'utf8'));
const directory = new URL('./evidence/', import.meta.url);
await mkdir(directory, { recursive: true });
const logs = [];
const originalInfo = console.info;
console.info = (...args) => { logs.push(args.join(' ')); originalInfo(...args); };
const server = createApp().listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const results = [];
try {
  for (const item of cases) {
    const response = await fetch(`http://127.0.0.1:${server.address().port}${item.path}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(item.body), signal: AbortSignal.timeout(120000),
    });
    const result = { ...item, status: response.status, response: await response.json(), checkedAt: new Date().toISOString() };
    results.push(result);
    originalInfo(`${item.name}: HTTP ${response.status}; expected HTTP ${item.expectedStatus}`);
    await writeFile(new URL('live-responses.json', directory), JSON.stringify({ mode: 'live Gemini/Tavily; semantic review required', results }, null, 2));
    if (response.status !== item.expectedStatus) process.exitCode = 1;
  }
} finally {
  await writeFile(new URL('live-tool-trace.txt', directory), logs.join('\n'));
  console.info = originalInfo;
  await new Promise(resolve => server.close(resolve));
}
