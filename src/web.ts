import 'dotenv/config';
import { createServer, IncomingMessage } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { configured } from './services/gemini.service.js';
import { RunCompetitiveResearchInputSchema } from './types/pipeline.types.js';
import { demoInput, demoPipeline } from './demo.js';
import { makePipeline } from './research.js';

const root = fileURLToPath(new URL('../src/widgets/out/', import.meta.url));
const types: Record<string, string> = {
    '.html': 'text/html',
    '.css': 'text/css',
    '.js': 'text/javascript',
    '.svg': 'image/svg+xml',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain',
    '.json': 'application/json',
};
const requestSchema = z.discriminatedUnion('mode', [
    z.object({ mode: z.literal('demo') }).strict(),
    z.object({ mode: z.literal('live'), input: RunCompetitiveResearchInputSchema.strict() }).strict(),
]);
async function body(req: IncomingMessage) {
    let data = '';
    req.setEncoding('utf8');
    for await (const chunk of req) {
        data += chunk;
        if (data.length > 16000) throw new Error('Too large');
    }
    return requestSchema.parse(JSON.parse(data));
}

export function webServer() {
    let busy = false;
    return createServer(async (req, res) => {
        const path = req.url?.split('?')[0] || '/';
        const host = req.headers.host || '';
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Referrer-Policy', 'no-referrer');
        res.setHeader('Cache-Control', 'no-store');
        const fail = (status: number, error: string) => {
            res.writeHead(status, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error }));
        };
        if (
            !/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host) ||
            (req.headers.origin && req.headers.origin !== 'http://' + host)
        )
            return fail(403, 'Use the local dashboard.');
        const ready = configured(process.env.GEMINI_API_KEY) && configured(process.env.TAVILY_API_KEY);
        if (req.method === 'GET' && path === '/api/status') {
            res.setHeader('Content-Type', 'application/json');
            return res.end(JSON.stringify({ ready, demoInput }));
        }
        if (req.method === 'POST' && path === '/api/research') {
            if (req.headers['content-type']?.split(';')[0] !== 'application/json')
                return fail(415, 'JSON required.');
            const request = await body(req).catch(() => null);
            if (!request) return fail(400, 'Enter a valid idea (1–2,000 characters).');
            if (request.mode === 'live' && !ready)
                return fail(503, 'Add both API keys to .env and restart the server.');
            if (busy) return fail(429, 'Another report is running. Please try again shortly.');
            busy = true;
            const send = (event: unknown) => res.write(JSON.stringify(event) + '\n');
            res.writeHead(200, { 'Content-Type': 'application/x-ndjson; charset=utf-8' });
            try {
                const input = request.mode === 'demo' ? demoInput : request.input;
                const pipeline = request.mode === 'demo' ? demoPipeline() : makePipeline();
                const result = await pipeline.runPipeline(input, (step) => send({ step }));
                send({ result: { ...result, mode: request.mode }, input });
            } catch {
                send({ error: 'Research stopped unexpectedly. Please retry.' });
            } finally {
                busy = false;
                res.end();
            }
            return;
        }
        if (req.method !== 'GET' || !/^\/[\w./-]*$/.test(path)) return fail(404, 'Not found.');
        const file = resolve(
            root,
            path === '/' ? 'index.html' : path.slice(1).replace(/\/$/, '') + (extname(path) ? '' : '.html'),
        );
        const type = types[extname(file)];
        if (!file.startsWith(resolve(root) + sep) || !type) return fail(404, 'Not found.');
        const bytes = await readFile(file).catch(() => null);
        if (!bytes) return fail(404, 'Not found. Run npm run build before starting.');
        res.writeHead(200, { 'Content-Type': type });
        res.end(bytes);
    });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const port = Number(process.env.GAPFINDER_PORT || 4173);
    webServer().listen(port, '127.0.0.1', () => console.log('GapFinder at http://127.0.0.1:' + port));
}
