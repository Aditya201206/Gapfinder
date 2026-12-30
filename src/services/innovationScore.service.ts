import { Injectable } from '@nitrostack/core';
import { GeminiService } from './gemini.service.js';
import {
    InnovationScoringOutput,
    InnovationScoringOutputSchema,
    MarketGapAnalysisOutput,
} from '../types/pipeline.types.js';
import { UnderstandIdeaOutput } from '../types/idea.types.js';
import { CompetitorProfile } from '../types/profile.types.js';

@Injectable({ deps: [GeminiService] })
export class InnovationScoreService {
    constructor(private readonly geminiService: GeminiService) {}

    async scoreInnovation(
        ideaAnalysis: UnderstandIdeaOutput,
        profiles: CompetitorProfile[],
        marketGaps: MarketGapAnalysisOutput,
    ): Promise<InnovationScoringOutput> {
        const result = await this.geminiService.generateStructuredOutput(
            'Estimate each dimension from 0 to 100. Explain the reasoning and uncertainty using these gaps and profiles. Give three recommendations and risks. No prediction of commercial success.\n' +
                JSON.stringify({ ideaAnalysis, profiles, marketGaps }),
            InnovationScoringOutputSchema.omit({ overallScore: true }),
        );
        const values = Object.values(result.dimensionScores);
        const overallScore = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
        return { ...result, overallScore };
    }
}
