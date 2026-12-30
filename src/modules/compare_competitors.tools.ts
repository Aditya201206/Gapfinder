import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { CompetitorComparisonService } from '../services/competitorComparison.service.js';
import { CompareCompetitorsInputSchema } from '../types/comparison.types.js';

function comparisonWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [CompetitorComparisonService] })
export class CompareCompetitorsTools {
    constructor(private readonly comparisonService: CompetitorComparisonService) {}

    @Tool({
        name: 'compare_competitors',
        description:
            'Compare competitor profiles across features, pricing, target audience, business model, strengths, and weaknesses to generate a comparative feature matrix.',
        inputSchema: CompareCompetitorsInputSchema,
    })
    @Widget(comparisonWidget('competitor-comparison'))
    async compareCompetitors(args: unknown) {
        const parsed = CompareCompetitorsInputSchema.safeParse(args);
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
            return await this.comparisonService.compare(input);
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
