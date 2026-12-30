import { z } from 'zod';
import { CompetitorSchema, WebUrl } from './competitor.js';

export const CompetitorProfileSchema = z.object({
    name: z.string().default('Unknown'),
    website: WebUrl,
    sources: z.array(z.object({ url: WebUrl, title: z.string(), excerpt: z.string() })).optional(),
    overview: z.string().default('Unknown'),
    problemSolved: z.string().default('Unknown'),
    targetCustomers: z.string().default('Unknown'),
    pricingModel: z.string().default('Unknown'),
    keyFeatures: z.array(z.string()).default([]),
    techStack: z.array(z.string()).default([]),
    businessModel: z.string().default('Unknown'),
    funding: z.string().default('Unknown'),
    strengths: z.array(z.string()).default([]),
    weaknesses: z.array(z.string()).default([]),
    usp: z.string().default('Unknown'),
});

export type CompetitorProfile = z.infer<typeof CompetitorProfileSchema>;

export const ExtractCompetitorProfilesInputSchema = z.object({
    competitors: z.array(CompetitorSchema).default([]),
    ideaAnalysis: z
        .object({
            category: z.string().optional(),
            coreProblem: z.string().optional(),
            targetAudience: z.string().optional(),
            valueProposition: z.string().optional(),
            keywords: z.array(z.string()).optional(),
        })
        .optional(),
});

export type ExtractCompetitorProfilesInput = z.infer<typeof ExtractCompetitorProfilesInputSchema>;

export const ExtractCompetitorProfilesOutputSchema = z.object({
    profiles: z.array(CompetitorProfileSchema),
    status: z.string().optional(),
    message: z.string().optional(),
});

export type ExtractCompetitorProfilesOutput = z.infer<typeof ExtractCompetitorProfilesOutputSchema>;
