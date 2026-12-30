import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { PipelineOrchestratorService } from '../services/pipelineOrchestrator.service.js';
import { RunCompetitiveResearchInputSchema } from '../types/pipeline.types.js';

function pipelineWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [PipelineOrchestratorService] })
export class RunCompetitiveResearchTools {
    constructor(private readonly orchestratorService: PipelineOrchestratorService) {}

    @Tool({
        name: 'run_competitive_research',
        description:
            'Execute the full 7-step AI Competitive Research pipeline for a product/startup idea automatically.',
        inputSchema: RunCompetitiveResearchInputSchema,
    })
    @Widget(pipelineWidget('pipeline-progress'))
    async runCompetitiveResearch(args: unknown) {
        const parsed = RunCompetitiveResearchInputSchema.safeParse(args);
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
            return await this.orchestratorService.runPipeline(input);
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
