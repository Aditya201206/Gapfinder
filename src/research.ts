import { TavilyClient } from './api/tavily.js';
import { GeminiService } from './services/gemini.service.js';
import { IdeaService } from './services/idea.service.js';
import { CompetitorDiscoveryService } from './services/competitorDiscovery.service.js';
import { CompetitorProfileService } from './services/competitorProfile.service.js';
import { CompetitorComparisonService } from './services/competitorComparison.service.js';
import { MarketGapService } from './services/marketGap.service.js';
import { InnovationScoreService } from './services/innovationScore.service.js';
import { ReportGeneratorService } from './services/reportGenerator.service.js';
import { PipelineOrchestratorService } from './services/pipelineOrchestrator.service.js';

export function makePipeline(ai = new GeminiService(), search = new TavilyClient()) {
    return new PipelineOrchestratorService(
        new IdeaService(ai),
        new CompetitorDiscoveryService(ai, search),
        new CompetitorProfileService(ai, search),
        new CompetitorComparisonService(),
        new MarketGapService(ai),
        new InnovationScoreService(ai),
        new ReportGeneratorService(ai),
    );
}
