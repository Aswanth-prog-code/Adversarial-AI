import { generateCreatorArgument } from './creatorEngine.js';
import { generateChallengerArgument } from './challengerEngine.js';
import { judgeIdea } from './judgeEngine.js';

export async function analyzeIdea(input) {
  const creator = await generateCreatorArgument(input);
  const challenger = await generateChallengerArgument(input);
  const judge = await judgeIdea({
    ...input,
    creator: creator.output,
    challenger: challenger.output
  });
  const aiGenerated = creator.aiGenerated && challenger.aiGenerated && judge.aiGenerated;
  return {
    creator: creator.output,
    challenger: challenger.output,
    judge: judge.output,
    provider: aiGenerated ? 'gemini' : 'deterministic-demo',
    aiGenerated
  };
}
