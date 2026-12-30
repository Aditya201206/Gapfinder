import { Injectable } from '@nitrostack/core';
import { CompareCompetitorsInput, CompareCompetitorsOutput } from '../types/comparison.types.js';

@Injectable({ deps: [] })
export class CompetitorComparisonService {
    async compare({ profiles }: CompareCompetitorsInput): Promise<CompareCompetitorsOutput> {
        if (!profiles.length) throw new Error('At least one competitor profile is required.');
        const rows = ['Pricing', 'Target customer', 'Key features', 'Positioning', 'Business model'];
        const comparisonTable = rows.map((feature, i) => ({
            feature,
            category: 'Profile',
            scores: Object.fromEntries(
                profiles.map((p) => [
                    p.name,
                    [p.pricingModel, p.targetCustomers, p.keyFeatures.join(', '), p.usp, p.businessModel][
                        i
                    ] || 'Unknown',
                ]),
            ),
        }));
        return {
            marketLeader: 'Undetermined',
            summary:
                'Compared ' +
                profiles.length +
                ' products. Unknown means the available evidence is insufficient.',
            topCompetitors: profiles.map((p) => ({
                name: p.name,
                badge: 'Compared',
                keyDifferentiator: p.usp,
            })),
            comparisonTable,
            featureMatrix: profiles.map((p) => ({
                name: p.name,
                pricing: p.pricingModel,
                targetAudience: p.targetCustomers,
                strengthsCount: p.strengths.length,
                weaknessesCount: p.weaknesses.length,
            })),
            status: 'success',
        };
    }
}
