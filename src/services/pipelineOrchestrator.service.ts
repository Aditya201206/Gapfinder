import { Injectable } from '@nitrostack/core';
import { IdeaService } from './idea.service.js';
import { CompetitorDiscoveryService } from './competitorDiscovery.service.js';
import { CompetitorProfileService } from './competitorProfile.service.js';
import { CompetitorComparisonService } from './competitorComparison.service.js';
import { MarketGapService } from './marketGap.service.js';
import { InnovationScoreService } from './innovationScore.service.js';
import { ReportGeneratorService } from './reportGenerator.service.js';
import {
    RunCompetitiveResearchInputSchema,
    RunCompetitiveResearchInput,
    RunCompetitiveResearchOutput,
    MarketGapAnalysisOutputSchema,
    InnovationScoringOutputSchema,
    GenerateReportOutputSchema,
} from '../types/pipeline.types.js';
import { UnderstandIdeaOutputSchema } from '../types/idea.types.js';
import { CompetitorSchema } from '../types/competitor.js';
import { CompetitorProfileSchema } from '../types/profile.types.js';
import { CompareCompetitorsOutputSchema } from '../types/comparison.types.js';
import { z } from 'zod';

export interface StepState {
    stepNumber: number;
    stepName: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    error?: string;
}

@Injectable({
    deps: [
        IdeaService,
        CompetitorDiscoveryService,
        CompetitorProfileService,
        CompetitorComparisonService,
        MarketGapService,
        InnovationScoreService,
        ReportGeneratorService,
    ],
})
export class PipelineOrchestratorService {
    constructor(
        private readonly ideaService: IdeaService,
        private readonly discoveryService: CompetitorDiscoveryService,
        private readonly profileService: CompetitorProfileService,
        private readonly comparisonService: CompetitorComparisonService,
        private readonly marketGapService: MarketGapService,
        private readonly innovationScoreService: InnovationScoreService,
        private readonly reportGeneratorService: ReportGeneratorService,
    ) {}

    async runPipeline(
        input: RunCompetitiveResearchInput,
        notify?: (step: StepState) => void,
    ): Promise<RunCompetitiveResearchOutput> {
        const steps: StepState[] = [
            'Understanding idea',
            'Finding competitors',
            'Checking sources',
            'Comparing products',
            'Identifying gaps',
            'Scoring the idea',
            'Writing the report',
        ].map((stepName, i) => ({ stepNumber: i + 1, stepName, status: 'pending' }));
        const output: RunCompetitiveResearchOutput = {
            steps,
            currentStep: 1,
            status: 'running',
            competitors: [],
            profiles: [],
            message: '',
            mode: 'live',
        };
        const stage = async <T>(index: number, run: () => Promise<T>) => {
            const step = steps[index];
            output.currentStep = step.stepNumber;
            step.status = 'running';
            notify?.({ ...step });
            const value = await run();
            step.status = 'completed';
            notify?.({ ...step });
            return value;
        };
        try {
            const idea = (output.ideaAnalysis = await stage(0, async () =>
                UnderstandIdeaOutputSchema.parse(
                    await this.ideaService.understand(RunCompetitiveResearchInputSchema.parse(input)),
                ),
            ));
            const competitors = (output.competitors = await stage(1, async () => {
                const found = await this.discoveryService.discover({ ...input, ...idea });
                if (found.status === 'error' || !found.competitors.length)
                    throw new Error('No competitors found.');
                return z.array(CompetitorSchema).min(1).parse(found.competitors);
            }));
            const profiles = (output.profiles = await stage(2, async () => {
                const result = await this.profileService.extractProfiles({ competitors, ideaAnalysis: idea });
                return z.array(CompetitorProfileSchema).min(1).parse(result.profiles);
            }));
            const comparison = (output.comparison = await stage(3, async () =>
                CompareCompetitorsOutputSchema.parse(await this.comparisonService.compare({ profiles })),
            ));
            const gaps = (output.marketGaps = await stage(4, async () =>
                MarketGapAnalysisOutputSchema.parse(
                    await this.marketGapService.analyzeGaps(idea, profiles, comparison),
                ),
            ));
            const scores = (output.innovationScores = await stage(5, async () =>
                InnovationScoringOutputSchema.parse(
                    await this.innovationScoreService.scoreInnovation(idea, profiles, gaps),
                ),
            ));
            output.report = await stage(6, async () =>
                GenerateReportOutputSchema.parse(
                    await this.reportGeneratorService.generateReport(
                        idea,
                        competitors,
                        profiles,
                        comparison,
                        gaps,
                        scores,
                    ),
                ),
            );
            return {
                ...output,
                generatedAt: new Date().toISOString(),
                success: true,
                status: 'success',
                message: 'Report complete.',
            };
        } catch (err) {
            const step = steps[output.currentStep - 1];
            step.status = 'failed';
            step.error =
                err instanceof z.ZodError
                    ? 'Invalid or incomplete data.'
                    : err instanceof Error
                      ? err.message
                      : 'Research failed.';
            notify?.({ ...step });
            return {
                ...output,
                success: false,
                status: 'failed',
                failedStep: step.stepName,
                error: step.error,
                message: step.stepName + ' failed. ' + step.error,
            };
        }
    }
}
