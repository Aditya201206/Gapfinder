import { z } from 'zod';
import { Injectable } from '@nitrostack/core';
import { GeminiService } from './gemini.service.js';
import { TavilyClient } from '../api/tavily.js';
import { WebUrl } from '../types/competitor.js';
import {
    CompetitorProfileSchema,
    ExtractCompetitorProfilesInput,
    ExtractCompetitorProfilesOutput,
} from '../types/profile.types.js';

@Injectable({ deps: [GeminiService, TavilyClient] })
export class CompetitorProfileService {
    constructor(
        private readonly ai: GeminiService,
        private readonly search: TavilyClient,
    ) {}

    async extractProfiles(input: ExtractCompetitorProfilesInput): Promise<ExtractCompetitorProfilesOutput> {
        if (!input.competitors.length) throw new Error('Provide at least one competitor.');
        const profiles = await Promise.all(
            input.competitors.slice(0, 3).map(async (comp) => {
                const domain = new URL(comp.website).hostname.replace(/^www\./, '');
                const { results } = await this.search.search('site:' + domain + ' pricing product features');
                const sources = results
                    .filter((row) => {
                        if (!WebUrl.safeParse(row.url).success || !row.content.trim()) return false;
                        const host = new URL(row.url).hostname;
                        return host === domain || host.endsWith('.' + domain);
                    })
                    .slice(0, 3)
                    .map((row) => ({ title: row.title, url: row.url, excerpt: row.content.slice(0, 900) }));
                if (comp.sourceUrl && !sources.some((row) => row.url === comp.sourceUrl)) {
                    if (new URL(comp.sourceUrl).hostname !== new URL(comp.website).hostname)
                        throw new Error('Source does not match the competitor website.');
                    sources.push({ title: comp.name, url: comp.sourceUrl, excerpt: comp.description });
                }
                if (!sources.length) throw new Error('No supporting sources found for ' + comp.name);
                const facts = await this.ai.generateStructuredOutput(
                    'Extract the competitor profile from the supplied excerpts only. For pricingModel and each keyFeatures entry copy a short exact phrase from an excerpt. For unsupported facts use Unknown or empty arrays. Do not infer funding, technology or a missing feature.\n' +
                        JSON.stringify({ name: comp.name, sources }),
                    CompetitorProfileSchema.omit({ name: true, website: true, sources: true }).extend({
                        overview: z.string().trim().min(1),
                        pricingModel: z.string(),
                        keyFeatures: z.array(z.string()),
                    }),
                );
                const supported = (text: string) =>
                    !!text.trim() &&
                    text.toLowerCase() !== 'unknown' &&
                    sources.some((s) => s.excerpt.includes(text));
                return {
                    ...facts,
                    name: comp.name,
                    website: comp.website,
                    sources,
                    pricingModel: supported(facts.pricingModel) ? facts.pricingModel : 'Unknown',
                    keyFeatures: facts.keyFeatures.filter(supported),
                };
            }),
        );
        return { profiles, status: 'success' };
    }
}
