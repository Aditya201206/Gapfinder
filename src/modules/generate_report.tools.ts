import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { ReportGeneratorService } from '../services/reportGenerator.service.js';
import { z } from 'zod';
import { UnderstandIdeaOutputSchema } from '../types/idea.types.js';
import { CompetitorSchema } from '../types/competitor.js';
import { CompetitorProfileSchema } from '../types/profile.types.js';
import { CompareCompetitorsOutputSchema } from '../types/comparison.types.js';
import { MarketGapAnalysisOutputSchema, InnovationScoringOutputSchema } from '../types/pipeline.types.js';

export const GenerateReportInputSchema = z.object({
    ideaAnalysis: UnderstandIdeaOutputSchema,
    competitors: z.array(CompetitorSchema).min(1),
    profiles: z.array(CompetitorProfileSchema).min(1),
    comparison: CompareCompetitorsOutputSchema,
    marketGaps: MarketGapAnalysisOutputSchema,
    innovationScores: InnovationScoringOutputSchema,
});

function pipelineWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [ReportGeneratorService] })
export class GenerateReportTools {
    constructor(private readonly reportService: ReportGeneratorService) {}

    @Tool({
        name: 'generate_report',
        description: 'Synthesize full C-level strategic report from competitive research data.',
        inputSchema: GenerateReportInputSchema,
    })
    @Widget(pipelineWidget('pipeline-progress'))
    async generateReport(args: unknown) {
        const parsed = GenerateReportInputSchema.safeParse(args);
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
            return await this.reportService.generateReport(
                input.ideaAnalysis,
                input.competitors,
                input.profiles,
                input.comparison,
                input.marketGaps,
                input.innovationScores,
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
