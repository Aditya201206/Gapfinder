import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { MarketGapService } from '../services/marketGap.service.js';
import { MarketGapAnalysisOutputSchema } from '../types/pipeline.types.js';
import { z } from 'zod';
import { UnderstandIdeaOutputSchema } from '../types/idea.types.js';
import { CompetitorProfileSchema } from '../types/profile.types.js';
import { CompareCompetitorsOutputSchema } from '../types/comparison.types.js';

export const MarketGapAnalysisInputSchema = z.object({
    ideaAnalysis: UnderstandIdeaOutputSchema,
    profiles: z.array(CompetitorProfileSchema).min(1),
    comparison: CompareCompetitorsOutputSchema,
});

function pipelineWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [MarketGapService] })
export class MarketGapAnalysisTools {
    constructor(private readonly marketGapService: MarketGapService) {}

    @Tool({
        name: 'market_gap_analysis',
        description: 'Analyze unaddressed market gaps, customer pain points, and whitespace opportunities.',
        inputSchema: MarketGapAnalysisInputSchema,
    })
    @Widget(pipelineWidget('pipeline-progress'))
    async analyzeMarketGaps(args: unknown) {
        const parsed = MarketGapAnalysisInputSchema.safeParse(args);
        if (!parsed.success) {
            return {
                status: 'failed',
                success: false,
                error:
                    'Invalid input. Check ' +
                    parsed.error.issues.map((issue) => issue.path.join('.')).join(', '),
            };
        }
        try {
            const input = parsed.data;
            return await this.marketGapService.analyzeGaps(
                input.ideaAnalysis,
                input.profiles,
                input.comparison,
            );
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
