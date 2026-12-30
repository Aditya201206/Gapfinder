import 'dotenv/config';
import { makePipeline } from '../dist/research.js';
import { configured } from '../dist/services/gemini.service.js';
import { demoInput } from '../dist/demo.js';

if (![process.env.GEMINI_API_KEY, process.env.TAVILY_API_KEY].every(configured)) {
    console.error('Live test requires both Gemini and Tavily API keys in .env.');
    process.exit(1);
}
const result = await makePipeline().runPipeline(demoInput, (step) => console.log(step.stepName, step.status));
if (
    !result.success ||
    !result.report ||
    !result.profiles.length ||
    !result.profiles.every((p) => p.sources?.length)
) {
    console.error(result.message);
    process.exit(1);
}
console.log(result.report.title);
for (const p of result.profiles)
    console.log(
        p.name,
        p.sources.map((s) => s.url),
    );
process.exit(0);
