import { Injectable } from '@nitrostack/core';
import { GeminiService } from './gemini.service.js';
import {
    UnderstandIdeaInput,
    UnderstandIdeaOutput,
    UnderstandIdeaOutputSchema,
} from '../types/idea.types.js';

@Injectable({ deps: [GeminiService] })
export class IdeaService {
    constructor(private readonly geminiService: GeminiService) {}

    async understand(input: UnderstandIdeaInput): Promise<UnderstandIdeaOutput> {
        const constraints = [];
        if (input.industry) constraints.push(`Industry: ${input.industry}`);
        if (input.geography) constraints.push(`Geography Focus: ${input.geography}`);
        if (input.targetAudience) constraints.push(`Target Audience Segment: ${input.targetAudience}`);

        const constraintsText =
            constraints.length > 0 ? `\nFocus Constraints:\n${constraints.join('\n')}` : '';

        const prompt = `You are an expert startup advisor and product strategist. Analyze the following product/startup idea and break it down into a structured form.
        
Product/Startup Idea:
"${input.idea}"
${constraintsText}

Tasks:
1. Identify the high-level industry sector or category this idea fits into.
2. Clearly formulate the core problem this idea is trying to solve.
3. Identify the primary target customer segment or user group.
4. Extract the unique value proposition (Value Prop) - why users would use this over alternatives.
5. Provide a list of 5-8 search keywords or search phrases (short 1-3 word terms) that can be used to search for competitors, existing projects, or products in this space. Avoid generic terms like "app", "software", or "website" unless combined with specific domain words.

Return the response strictly adhering to the requested JSON schema.`;

        return this.geminiService.generateStructuredOutput(prompt, UnderstandIdeaOutputSchema);
    }
}
