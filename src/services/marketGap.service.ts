import { Injectable } from '@nitrostack/core';
import { GeminiService } from './gemini.service.js';
import { MarketGapAnalysisOutput, MarketGapAnalysisOutputSchema } from '../types/pipeline.types.js';
import { UnderstandIdeaOutput } from '../types/idea.types.js';
import { CompetitorProfile } from '../types/profile.types.js';
import { CompareCompetitorsOutput } from '../types/comparison.types.js';

@Injectable({ deps: [GeminiService] })
export class MarketGapService {
    constructor(private readonly geminiService: GeminiService) {}

    async analyzeGaps(
        ideaAnalysis: UnderstandIdeaOutput,
        profiles: CompetitorProfile[],
        comparison: CompareCompetitorsOutput,
    ): Promise<MarketGapAnalysisOutput> {
        const result = await this.geminiService.generateStructuredOutput(
            'Compare the idea with these products. Rank up to four potential gaps by expected impact and effort. Give qualitative opportunitySize and difficulty, the target segment and an experiment to validate each hypothesis. Mention product names when relevant. Missing evidence does not mean a competitor lacks a feature.\n' +
                JSON.stringify({ ideaAnalysis, profiles, comparison }),
            MarketGapAnalysisOutputSchema,
        );
        return result;
    }
}
