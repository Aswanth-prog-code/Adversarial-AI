import { generateGeminiJson, isGeminiConfigured, serviceError } from './geminiClient.js';

export async function judgeIdea(input) {
  if (!isGeminiConfigured()) {
    return {
      provider: 'deterministic-demo',
      aiGenerated: false,
      output: {
        verdict: 'Promising only if early user research confirms a recurring unmet need.',
        overallScore: 50,
        strengths: ['The idea can be tested through low-cost user discovery.'],
        weaknesses: ['Demand, differentiation, and feasibility have not been independently verified.'],
        recommendations: ['Interview intended users.', 'Test a small prototype before making a larger investment.'],
        rationale: 'This clearly labelled demo assessment uses a neutral midpoint because the available information is limited; it is not AI-generated.'
      }
    };
  }
  const output = await generateGeminiJson({
    role: 'judge',
    ...input,
    supporting: input.creator,
    opposing: input.challenger
  });
  if (typeof output.verdict !== 'string' || !Number.isInteger(output.overallScore) ||
      output.overallScore < 0 || output.overallScore > 100 ||
      !isStringArray(output.strengths) ||
      !isStringArray(output.weaknesses) ||
      !isStringArray(output.recommendations) ||
      typeof output.rationale !== 'string') {
    throw serviceError('Gemini returned an incomplete Judge analysis.');
  }
  return { provider: 'gemini', aiGenerated: true, output };
}

function isStringArray(value) {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}
