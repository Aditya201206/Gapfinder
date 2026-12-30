import { Injectable } from '@nitrostack/core';
import { z } from 'zod';
import { GeminiService } from './gemini.service.js';
import { TavilyClient, TavilySearchResult } from '../api/tavily.js';
import { DiscoverCompetitorsInput, DiscoverCompetitorsOutput, WebUrl } from '../types/competitor.js';

@Injectable({ deps: [GeminiService, TavilyClient] })
export class CompetitorDiscoveryService {
    constructor(
        private readonly ai: GeminiService,
        private readonly search: TavilyClient,
    ) {}

    async discover(input: DiscoverCompetitorsInput): Promise<DiscoverCompetitorsOutput> {
        const focus =
            input.valueProposition ||
            input.valueProp ||
            input.coreProblem ||
            input.problem ||
            input.idea ||
            input.category;
        if (!focus?.trim()) throw new Error('Provide an idea or problem to research.');
        const query = [focus.slice(0, 200), input.geography, input.targetAudience || input.targetUser]
            .join(' ')
            .trim();
        const terms = Array.isArray(input.keywords) ? input.keywords.slice(0, 3).join(' ') : input.keywords;
        const pages = await Promise.all([
            this.search.search(query + ' alternatives', 8),
            this.search.search([terms || query, input.geography, 'competing products pricing'].join(' '), 8),
        ]);
        const unique = new Map<string, TavilySearchResult>();
        for (const item of pages.flatMap((p) => p.results)) {
            if (!WebUrl.safeParse(item.url).success || !item.content.trim()) continue;
            const host = new URL(item.url).hostname.replace(/^www\./, '');
            if (!unique.has(host)) unique.set(host, { ...item, content: item.content.slice(0, 650) });
        }
        const results = [...unique.values()];
        if (!results.length) throw new Error('No search evidence found. Broaden the idea or region.');
        const selection = await this.ai.generateStructuredOutput(
            'Select up to three direct competitors from these numbered results. Use only official product sites, never directories or articles. Return zero-based indices, product names and specific reasons for overlap. Return an empty list if none match.\n' +
                JSON.stringify({ input, candidates: results.map((row, index) => ({ index, ...row })) }),
            z.object({
                matches: z
                    .array(
                        z.object({
                            index: z.number().int().nonnegative(),
                            name: z.string().trim().min(1),
                            reason: z.string(),
                        }),
                    )
                    .max(3),
            }),
        );
        const seen = new Set<string>();
        const competitors = selection.matches.flatMap(({ index, name, reason }) => {
            const item = results[index];
            if (!item || seen.has(item.url) || seen.has(name.toLowerCase())) return [];
            seen.add(item.url);
            seen.add(name.toLowerCase());
            return [
                {
                    name,
                    website: new URL(item.url).origin,
                    sourceUrl: item.url,
                    description: item.content,
                    reason,
                },
            ];
        });
        if (!competitors.length) throw new Error('No relevant competitors found. Try a broader description.');
        return { competitors, status: 'success' };
    }
}
