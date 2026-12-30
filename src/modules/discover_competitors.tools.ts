import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { CompetitorDiscoveryService } from '../services/competitorDiscovery.service.js';
import { DiscoverCompetitorsInputSchema } from '../types/competitor.js';

function competitorListWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [CompetitorDiscoveryService] })
export class DiscoverCompetitorsTools {
    constructor(private readonly discoveryService: CompetitorDiscoveryService) {}

    @Tool({
        name: 'discover_competitors',
        description:
            'Discover relevant competitors for a startup or product idea based on its structured properties and keywords using search engine APIs.',
        inputSchema: DiscoverCompetitorsInputSchema,
    })
    @Widget(competitorListWidget('competitor-list'))
    async discoverCompetitors(args: unknown) {
        const parsed = DiscoverCompetitorsInputSchema.safeParse(args);
        if (!parsed.success) {
            return {
                status: 'failed',
                success: false,
                error:
                    'Invalid input. Check ' +
                    parsed.error.issues.map((issue) => issue.path.join('.')).join(', '),
            };
        }
        try {
            const input = parsed.data;
            return await this.discoveryService.discover(input);
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
