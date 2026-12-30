import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { InnovationScoreService } from '../services/innovationScore.service.js';
import { z } from 'zod';
import { UnderstandIdeaOutputSchema } from '../types/idea.types.js';
import { CompetitorProfileSchema } from '../types/profile.types.js';
import { MarketGapAnalysisOutputSchema } from '../types/pipeline.types.js';

export const InnovationScoringInputSchema = z.object({
    ideaAnalysis: UnderstandIdeaOutputSchema,
    profiles: z.array(CompetitorProfileSchema).min(1),
    marketGaps: MarketGapAnalysisOutputSchema,
});

function pipelineWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [InnovationScoreService] })
export class InnovationScoringTools {
    constructor(private readonly scoreService: InnovationScoreService) {}

    @Tool({
        name: 'innovation_scoring',
        description: 'Calculate innovation index and potential scores across market dimensions.',
        inputSchema: InnovationScoringInputSchema,
    })
    @Widget(pipelineWidget('pipeline-progress'))
    async scoreInnovation(args: unknown) {
        const parsed = InnovationScoringInputSchema.safeParse(args);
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
            return await this.scoreService.scoreInnovation(
                input.ideaAnalysis,
                input.profiles,
                input.marketGaps,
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
