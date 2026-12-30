import { z } from 'zod';
import { makePipeline } from './research.js';

export const demoInput = {
    idea: 'A voice interview coach for students practising on slow mobile connections.',
    industry: 'Education',
    targetAudience: 'University students',
    geography: 'India',
};

const examples = [
    { name: 'LoopDesk', price: '$18/month', feature: 'Live video interviews', audience: 'Job seekers' },
    { name: 'PromptNest', price: 'Free', feature: 'Text practice questions', audience: 'Students' },
];

const pages = examples.map((p) => ({
    title: p.name + ' plans',
    url: 'https://' + p.name.toLowerCase() + '.example/plans',
    content: p.feature + ' for ' + p.audience + '. ' + p.price + '.',
}));

// Fixed fictional data exercises the same seven services without contacting either provider.
export function demoPipeline() {
    const replies: Record<string, unknown> = {
        category: {
            category: demoInput.industry,
            coreProblem: 'Video practice breaks on unstable connections.',
            targetAudience: demoInput.targetAudience,
            valueProposition: demoInput.idea,
            keywords: ['voice interview', 'offline practice', 'campus recruitment'],
        },
        matches: {
            matches: examples.map((p, index) => ({
                index,
                name: p.name,
                reason: p.feature + ' supports interview preparation.',
            })),
        },
        gaps: {
            gaps: [
                {
                    title: 'Record first, sync later',
                    description:
                        'Test whether students complete more mock interviews if they can record offline and upload later.',
                    opportunitySize: 'Potentially high',
                    difficulty: 'Medium',
                    targetSegment: 'Students with intermittent data',
                },
                {
                    title: 'Practice in short bursts',
                    description: 'Pilot a three-minute audio response with one coaching tip between classes.',
                    opportunitySize: 'Uncertain',
                    difficulty: 'Low',
                    targetSegment: 'Commuters',
                },
            ],
            unaddressedProblems: ['Unreliable video on shared networks'],
            whitespaceOpportunities: ['Asynchronous voice feedback'],
        },
        dimensionScores: {
            dimensionScores: {
                problemUniqueness: 78,
                marketTiming: 72,
                moatPotential: 56,
                executionFeasibility: 82,
            },
            explanation:
                'Offline recording is feasible, but other interview tools could copy it. Demand still needs testing.',
            recommendations: [
                'Interview ten students.',
                'Test recording with mobile data off.',
                'Measure completed sessions against video practice.',
            ],
            riskFactors: ['Voice privacy', 'Unproven willingness to pay'],
        },
        title: {
            title: 'Interview practice on slow connections',
            executiveSummary:
                'LoopDesk offers video practice and PromptNest offers text questions. Neither sample excerpt establishes whether students can practise speaking offline.',
            sections: [
                {
                    heading: 'A campus pilot',
                    content:
                        'Recruit a placement club. Compare completion rates for recorded and live interviews over two weeks.',
                },
            ],
            keyTakeaways: ['Validate the connection problem before building a full coaching platform.'],
        },
    };
    const pipeline = makePipeline(
        {
            async generateStructuredOutput<S extends z.ZodTypeAny>(
                prompt: string,
                schema: S,
            ): Promise<z.output<S>> {
                const shape = (schema as unknown as z.AnyZodObject).shape;
                const sample = examples.find((p) => prompt.includes(p.name));
                const data =
                    shape.overview && sample
                        ? {
                              overview: sample.feature + ' for ' + sample.audience,
                              problemSolved: 'Interview practice',
                              pricingModel: sample.price,
                              keyFeatures: [sample.feature],
                              targetCustomers: sample.audience,
                              usp: sample.feature,
                              businessModel: sample.price === 'Free' ? 'Free' : 'Subscription',
                          }
                        : replies[Object.keys(replies).find((field) => field in shape) || ''];
                return schema.parse(data);
            },
        },
        {
            async search() {
                return { results: pages };
            },
        },
    );
    return {
        async runPipeline(...args: Parameters<typeof pipeline.runPipeline>) {
            return { ...(await pipeline.runPipeline(...args)), mode: 'demo' as const };
        },
    };
}
