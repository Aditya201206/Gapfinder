import { ToolDecorator as Tool, Widget, Injectable } from '@nitrostack/core';
import { CompetitorProfileService } from '../services/competitorProfile.service.js';
import { ExtractCompetitorProfilesInputSchema } from '../types/profile.types.js';

function profileWidget(route: string) {
    return {
        route,
        prefersBorder: true,
    };
}

@Injectable({ deps: [CompetitorProfileService] })
export class ExtractCompetitorProfilesTools {
    constructor(private readonly profileService: CompetitorProfileService) {}

    @Tool({
        name: 'extract_competitor_profiles',
        description:
            'Extract comprehensive competitor profiles including pricing, features, business model, funding, strengths, weaknesses, and USP.',
        inputSchema: ExtractCompetitorProfilesInputSchema,
    })
    @Widget(profileWidget('competitor-profile'))
    async extractProfiles(args: unknown) {
        const parsed = ExtractCompetitorProfilesInputSchema.safeParse(args);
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
            return await this.profileService.extractProfiles(input);
        } catch (err) {
            return {
                status: 'failed',
                success: false,
                error: err instanceof Error ? err.message : 'Research failed.',
            };
        }
    }
}
