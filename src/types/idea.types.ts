import { z } from 'zod';

export const UnderstandIdeaInputSchema = z.object({
    idea: z.string().trim().max(2000).min(1, 'Idea text is required'),
    industry: z.string().trim().max(150).optional(),
    geography: z.string().trim().max(150).optional(),
    targetAudience: z.string().trim().max(150).optional(),
});

export type UnderstandIdeaInput = z.infer<typeof UnderstandIdeaInputSchema>;

export const UnderstandIdeaOutputSchema = z.object({
    category: z
        .string()
        .trim()
        .min(1)
        .describe('The industry sector or business category the idea fits into'),
    coreProblem: z.string().trim().min(1).describe('The core problem that the idea aims to solve'),
    targetAudience: z.string().trim().min(1).describe('The primary customer segment or target user group'),
    valueProposition: z
        .string()
        .trim()
        .min(1)
        .describe('The unique value proposition or why users would choose this product'),
    keywords: z
        .array(z.string())
        .min(1)
        .describe('List of search keywords/entities for competitor discovery (5-8 terms)'),
});

export type UnderstandIdeaOutput = z.infer<typeof UnderstandIdeaOutputSchema>;
