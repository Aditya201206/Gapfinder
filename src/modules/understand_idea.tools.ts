import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { IdeaService } from '../services/idea.service.js';
import { UnderstandIdeaInputSchema } from '../types/idea.types.js';

function ideaSummaryWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [IdeaService] })
export class UnderstandIdeaTools {
    constructor(private readonly ideaService: IdeaService) {}

    @Tool({
        name: 'understand_idea',
        description:
            'Analyze a raw product or startup idea to identify industry category, core problem, target segment, value proposition, and competitor search keywords.',
        inputSchema: UnderstandIdeaInputSchema,
    })
    @Widget(ideaSummaryWidget('idea-summary'))
    async understandIdea(args: unknown) {
        const parsed = UnderstandIdeaInputSchema.safeParse(args);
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
            return await this.ideaService.understand(input);
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
