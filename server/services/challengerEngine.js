import { generateGeminiJson, isGeminiConfigured, serviceError } from './geminiClient.js';

export async function generateChallengerArgument(input) {
  if (!isGeminiConfigured()) {
    return {
      provider: 'deterministic-demo',
      aiGenerated: false,
      output: {
        counterargument: `Before committing to "${input.idea}", verify that the problem is significant and that existing alternatives do not already serve ${input.category} users adequately.`,
        weaknesses: ['The target audience and evidence of demand are not yet established.'],
        risks: ['Development effort may exceed the value users place on solving the problem.'],
        assumptions: ['Potential users will change their current behavior to use this idea.']
      }
    };
  }
  const output = await generateGeminiJson({ role: 'challenger', ...input });
  if (typeof output.counterargument !== 'string' ||
      !isStringArray(output.weaknesses) ||
      !isStringArray(output.risks) ||
      !isStringArray(output.assumptions)) {
    throw serviceError('Gemini returned an incomplete Challenger analysis.');
  }
  return { provider: 'gemini', aiGenerated: true, output };
}

function isStringArray(value) {
  return Array.isArray(value) && value.every(item => typeof item === 'string');
}
