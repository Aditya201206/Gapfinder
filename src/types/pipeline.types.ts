import { z } from 'zod';
import { UnderstandIdeaInputSchema, UnderstandIdeaOutputSchema } from './idea.types.js';
import { CompetitorSchema } from './competitor.js';
import { CompetitorProfileSchema } from './profile.types.js';
import { CompareCompetitorsOutputSchema } from './comparison.types.js';

export const RunCompetitiveResearchInputSchema = UnderstandIdeaInputSchema;

export type RunCompetitiveResearchInput = z.infer<typeof RunCompetitiveResearchInputSchema>;

export const MarketGapSchema = z.object({
    title: z.string().trim().min(1),
    description: z.string(),
    opportunitySize: z.string().default('Unknown'),
    difficulty: z.string().default('Unknown'),
    targetSegment: z.string().default('Unknown'),
});

export const MarketGapAnalysisOutputSchema = z.object({
    gaps: z.array(MarketGapSchema).min(1),
    unaddressedProblems: z.array(z.string()).default([]),
    whitespaceOpportunities: z.array(z.string()).default([]),
});

export type MarketGapAnalysisOutput = z.infer<typeof MarketGapAnalysisOutputSchema>;

export const InnovationScoringOutputSchema = z.object({
    overallScore: z.number().int().min(0).max(100),
    explanation: z.string().trim().min(1),
    dimensionScores: z.object({
        problemUniqueness: z.number().int().min(0).max(100),
        marketTiming: z.number().int().min(0).max(100),
        moatPotential: z.number().int().min(0).max(100),
        executionFeasibility: z.number().int().min(0).max(100),
    }),
    recommendations: z.array(z.string()).min(1),
    riskFactors: z.array(z.string()).default([]),
});

export type InnovationScoringOutput = z.infer<typeof InnovationScoringOutputSchema>;

export const ReportSectionSchema = z.object({
    heading: z.string(),
    content: z.string(),
    type: z.string().default('text'),
});

export const GenerateReportOutputSchema = z.object({
    title: z.string().trim().min(1),
    executiveSummary: z.string().trim().min(1),
    sections: z.array(ReportSectionSchema).min(1),
    keyTakeaways: z.array(z.string()).default([]),
});

export type GenerateReportOutput = z.infer<typeof GenerateReportOutputSchema>;

export const PipelineStepResultSchema = z.object({
    stepNumber: z.number(),
    stepName: z.string(),
    status: z.enum(['pending', 'running', 'completed', 'failed']),
    error: z.string().optional(),
});

export const RunCompetitiveResearchOutputSchema = z.object({
    currentStep: z.number().default(7),
    steps: z.array(PipelineStepResultSchema).default([]),
    ideaAnalysis: UnderstandIdeaOutputSchema.optional(),
    competitors: z.array(CompetitorSchema).default([]),
    profiles: z.array(CompetitorProfileSchema).default([]),
    comparison: CompareCompetitorsOutputSchema.optional(),
    marketGaps: MarketGapAnalysisOutputSchema.optional(),
    innovationScores: InnovationScoringOutputSchema.optional(),
    report: GenerateReportOutputSchema.optional(),
    status: z.string().default('success'),
    message: z.string().default('Pipeline executed successfully.'),
    error: z.string().optional(),
    failedStep: z.string().optional(),
    success: z.boolean().optional(),
    failedStage: z.string().optional(),
    mode: z.enum(['live', 'demo']).optional(),
    generatedAt: z.string().optional(),
});

export type RunCompetitiveResearchOutput = z.infer<typeof RunCompetitiveResearchOutputSchema>;
