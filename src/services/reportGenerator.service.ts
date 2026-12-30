import { Injectable } from '@nitrostack/core';
import { GeminiService } from './gemini.service.js';
import {
    GenerateReportOutput,
    GenerateReportOutputSchema,
    InnovationScoringOutput,
    MarketGapAnalysisOutput,
} from '../types/pipeline.types.js';
import { UnderstandIdeaOutput } from '../types/idea.types.js';
import { CompetitorProfile } from '../types/profile.types.js';
import { CompareCompetitorsOutput } from '../types/comparison.types.js';
import { Competitor } from '../types/competitor.js';

@Injectable({ deps: [GeminiService] })
export class ReportGeneratorService {
    constructor(private readonly geminiService: GeminiService) {}

    async generateReport(
        ideaAnalysis: UnderstandIdeaOutput,
        competitors: Competitor[],
        profiles: CompetitorProfile[],
        comparison: CompareCompetitorsOutput,
        marketGaps: MarketGapAnalysisOutput,
        innovationScores: InnovationScoringOutput,
    ): Promise<GenerateReportOutput> {
        const result = await this.geminiService.generateStructuredOutput(
            'Write a concise competitive research report. Include positioning, evidence limitations and specific next experiments. Reference competitor names in context. Treat gaps as hypotheses. Use only the supplied score and evidence.\n' +
                JSON.stringify({
                    ideaAnalysis,
                    competitors,
                    profiles,
                    comparison,
                    marketGaps,
                    innovationScores,
                }),
            GenerateReportOutputSchema,
        );
        return result;
    }
}
