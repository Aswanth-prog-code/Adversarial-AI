import { generateGeminiJson, isGeminiConfigured, serviceError } from './geminiClient.js';

export async function generateCreatorArgument(input) {
  if (!isGeminiConfigured()) {
    return {
      provider: 'deterministic-demo',
      aiGenerated: false,
      output: {
        argument: `A potential case for "${input.idea}" is that a focused solution in ${input.category} could address a real need if its intended users experience the problem often enough.`,
        strengths: ['The idea identifies a problem area that can be investigated with user research.'],
        assumptions: ['The target users experience this problem and would adopt a dedicated solution.']
      }
    };
  }
  const output = await generateGeminiJson({ role: 'creator', ...input });
  if (typeof output.argument !== 'string' ||
      !isStringArray(output.strengths) ||
      !isStringArray(output.assumptions)) {
    throw serviceError('Gemini returned an incomplete Creator analysis.');
  }
  return { provider: 'gemini', aiGenerated: true, output };
}

function isStringArray(value) {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}
