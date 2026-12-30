import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { demoInput, demoPipeline } from '../dist/demo.js';
import { makePipeline } from '../dist/research.js';
import { webServer } from '../dist/web.js';
import { CompetitorDiscoveryService } from '../dist/services/competitorDiscovery.service.js';
import { CompetitorProfileService } from '../dist/services/competitorProfile.service.js';
import { InnovationScoringOutputSchema } from '../dist/types/pipeline.types.js';
import { TavilyClient } from '../dist/api/tavily.js';

process.env.GEMINI_API_KEY = '';
process.env.TAVILY_API_KEY = '';

test('seven stages, deterministic mean and retained evidence', async () => {
    const steps = [];
    const out = await demoPipeline().runPipeline(demoInput, (s) => steps.push(s));
    assert.equal(out.mode, 'demo');
    assert.equal(out.status, 'success');
    assert.deepEqual(
        steps.filter((s) => s.status === 'completed').map((s) => s.stepNumber),
        [1, 2, 3, 4, 5, 6, 7],
    );
    assert.equal(out.innovationScores.overallScore, 72);
    assert.equal(out.comparison.comparisonTable[0].scores.LoopDesk, '$18/month');
    assert.equal(out.profiles[1].sources[0].url, 'https://promptnest.example/plans');
    assert.equal(out.profiles[1].pricingModel, 'Free');
    assert.ok(out.report.sections.length);
});

test('blank input and missing credentials never produce fake reports', async () => {
    for (const idea of ['   ', demoInput.idea]) {
        const result = await makePipeline().runPipeline({ idea });
        assert.equal(result.status, 'failed');
        assert.equal(result.currentStep, 1);
        assert.equal(result.innovationScores, undefined);
        assert.equal(result.report, undefined);
    }
    await assert.rejects(new TavilyClient().search('example'), /TAVILY_API_KEY/);
    assert.equal(InnovationScoringOutputSchema.safeParse({}).success, false);
});

test('empty results stop discovery before scoring', async () => {
    const sample = await demoPipeline().runPipeline(demoInput);
    const result = await makePipeline(
        { generateStructuredOutput: async () => sample.ideaAnalysis },
        { search: async () => ({ results: [] }) },
    ).runPipeline(demoInput);
    assert.equal(result.currentStep, 2);
    assert.equal(result.steps[1].status, 'failed');
    assert.equal(result.steps[2].status, 'pending');
    assert.equal(result.report, undefined);
});

test('invented candidate indices and unsafe links cannot become competitors', async () => {
    const service = new CompetitorDiscoveryService(
        { generateStructuredOutput: async () => ({ matches: [{ index: 8, name: 'Unknown' }] }) },
        {
            search: async () => ({
                results: [
                    { url: 'javascript:alert(1)', content: 'fake' },
                    { url: 'https://real.example', content: 'real' },
                ],
            }),
        },
    );
    await assert.rejects(service.discover(demoInput), /No relevant/);
});

test('pricing and feature quotes must occur in the relevant domain excerpts', async () => {
    const service = new CompetitorProfileService(
        {
            generateStructuredOutput: async () => ({
                pricingModel: '$300',
                keyFeatures: ['Offline audio', 'Live video'],
            }),
        },
        {
            search: async () => ({
                results: [
                    { url: 'https://other.example', content: 'Offline audio $300' },
                    { url: 'https://voice.example/a', title: 'Audio', content: 'Live video' },
                ],
            }),
        },
    );
    const {
        profiles: [profile],
    } = await service.extractProfiles({ competitors: [{ name: 'Voice', website: 'https://voice.example' }] });
    assert.equal(profile.pricingModel, 'Unknown');
    assert.deepEqual(profile.keyFeatures, ['Live video']);
    assert.equal(profile.sources.length, 1);
});

test('web stream separates demo and live runs, rejects invalid requests and cross-origin posts', async (t) => {
    const server = webServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const url = 'http://127.0.0.1:' + server.address().port;
    const post = (data, origin = url) =>
        fetch(url + '/api/research', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Origin: origin },
            body: JSON.stringify(data),
        });
    assert.equal((await post({ mode: 'live', input: demoInput })).status, 503);
    assert.equal((await post({ mode: 'demo', input: demoInput })).status, 400);
    assert.equal((await post({ mode: 'demo' }, 'https://other.example')).status, 403);
    assert.equal((await fetch(url + '/.env')).status, 404);
    const events = (await (await post({ mode: 'demo' })).text())
        .trim()
        .split('\n')
        .map((s) => JSON.parse(s));
    assert.equal(events.length, 15);
    assert.equal(events.at(-1).result.mode, 'demo');
    assert.equal(events.at(-1).result.success, true);
});

test('MCP registers all research tools and fails visibly without keys', { timeout: 20000 }, async () => {
    const client = new Client({ name: 'gapfinder-test', version: '1' });
    const transport = new StdioClientTransport({
        command: process.execPath,
        args: ['dist/index.js'],
        env: { ...process.env },
        stderr: 'ignore',
    });
    try {
        await client.connect(transport);
        const { tools } = await client.listTools();
        assert.equal(tools.length, 8);
        const response = await client.callTool({ name: 'run_competitive_research', arguments: demoInput });
        assert.equal(response.structuredContent.status, 'failed');
        assert.match(response.structuredContent.error, /GEMINI_API_KEY/);
    } finally {
        await client.close();
    }
});

test('Gemini SDK and Tavily request/response contracts using intercepted HTTP', async (t) => {
    const sample = await demoPipeline().runPipeline(demoInput);
    process.env.GEMINI_API_KEY = 'test-only';
    process.env.TAVILY_API_KEY = 'test-only';
    t.after(() => {
        process.env.GEMINI_API_KEY = '';
        process.env.TAVILY_API_KEY = '';
    });
    const answers = [
        sample.ideaAnalysis,
        { matches: [{ index: 0, name: 'LoopDesk', reason: 'Interview practice' }] },
        sample.profiles[0],
        sample.marketGaps,
        sample.innovationScores,
        sample.report,
    ];
    let searches = 0;
    t.mock.method(globalThis, 'fetch', async (url, options) => {
        const payload = JSON.parse(options.body);
        if (String(url) === 'https://api.tavily.com/search') {
            assert.equal(options.headers.Authorization, 'Bearer test-only');
            assert.ok(payload.query);
            searches++;
            const [{ title, url: source, excerpt: content }] = sample.profiles[0].sources;
            return Response.json({ results: [{ title, url: source, content }] });
        }
        assert.match(String(url), /generateContent/);
        assert.equal(payload.generationConfig.responseMimeType, 'application/json');
        assert.ok(payload.generationConfig.responseJsonSchema.properties);
        return Response.json({
            candidates: [
                {
                    content: { role: 'model', parts: [{ text: JSON.stringify(answers.shift()) }] },
                    finishReason: 'STOP',
                },
            ],
        });
    });
    const result = await makePipeline().runPipeline(demoInput);
    assert.equal(result.status, 'success', result.message);
    assert.equal(searches, 3);
    assert.equal(answers.length, 0);
    assert.equal(result.report.title, sample.report.title);
});
