import { Injectable } from '@nitrostack/core';
import { z } from 'zod';
import { configured } from '../services/gemini.service.js';

export const TavilySearchResultSchema = z.object({
    title: z.string(),
    url: z.string(),
    content: z.string(),
    score: z.number().optional(),
});
export const TavilySearchResponseSchema = z.object({ results: z.array(TavilySearchResultSchema) });
export type TavilySearchResult = z.infer<typeof TavilySearchResultSchema>;
export type TavilySearchResponse = z.infer<typeof TavilySearchResponseSchema>;

@Injectable({ deps: [] })
export class TavilyClient {
    async search(query: string, maxResults = 5): Promise<TavilySearchResponse> {
        const key = process.env.TAVILY_API_KEY?.trim();
        if (!configured(key)) throw new Error('Set TAVILY_API_KEY in .env and restart GapFinder.');
        for (let attempt = 0; ; attempt++) {
            const response = await fetch('https://api.tavily.com/search', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
                body: JSON.stringify({
                    query: query.slice(0, 380),
                    search_depth: 'basic',
                    max_results: maxResults,
                }),
                signal: AbortSignal.timeout(15000),
            }).catch(() => null);
            if (response?.ok) {
                const data = await response.json().catch(() => null);
                const parsed = TavilySearchResponseSchema.safeParse(data);
                if (!parsed.success) throw new Error('Tavily returned an invalid search response.');
                return parsed.data;
            }
            if (!attempt && (!response || response.status === 429 || response.status >= 500)) {
                await new Promise((resolve) => setTimeout(resolve, 1000));
                continue;
            }
            throw new Error(
                'Tavily search failed' +
                    (response ? ' (HTTP ' + response.status + ')' : '') +
                    '. Check your key, network and quota.',
            );
        }
    }
}
