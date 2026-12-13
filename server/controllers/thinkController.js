import crypto from 'node:crypto';
import { generateChallengerArgument } from '../services/challengerEngine.js';
import { generateCreatorArgument } from '../services/creatorEngine.js';
import { analyzeIdea } from '../services/ideaAnalysisEngine.js';
import { judgeIdea } from '../services/judgeEngine.js';
import { getAnalysis, listAnalyses, saveAnalysis } from '../services/thinkStore.js';

export async function challengeIdea(req, res, next) {
  try {
    const input = validateIdea(req.body);
    const result = await analyzeIdea(input);
    const record = await saveAnalysis({
      id: crypto.randomUUID(),
      ...input,
      ...result,
      createdAt: new Date().toISOString()
    });
    res.status(201).json(formatAnalysis(record));
  } catch (error) {
    next(error);
  }
}

export async function createCreatorArgument(req, res, next) {
  try {
    const input = validateIdea(req.body);
    res.json(await generateCreatorArgument(input));
  } catch (error) {
    next(error);
  }
}

export async function createChallengerArgument(req, res, next) {
  try {
    const input = validateIdea(req.body);
    res.json(await generateChallengerArgument(input));
  } catch (error) {
    next(error);
  }
}

export async function createJudgeVerdict(req, res, next) {
  try {
    const input = validateIdea(req.body);
    const creator = validateArgument(req.body.creator, 'Creator argument');
    const challenger = validateArgument(req.body.challenger, 'Challenger argument');
    res.json(await judgeIdea({ ...input, creator, challenger }));
  } catch (error) {
    next(error);
  }
}

export async function getThinkHistory(_req, res, next) {
  try {
    res.json({ analyses: await listAnalyses() });
  } catch (error) {
    next(error);
  }
}

export async function getThinkAnalysis(req, res, next) {
  try {
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid analysis ID.' });
    }
    const analysis = await getAnalysis(req.params.id);
    if (!analysis) return res.status(404).json({ error: 'Think analysis not found.' });
    res.json(formatAnalysis(analysis));
  } catch (error) {
    next(error);
  }
}

function formatAnalysis(analysis) {
  const judge = analysis.arguments?.judge || {};
  return {
    ...analysis,
    strengths: judge.strengths || [],
    weaknesses: judge.weaknesses || [],
    recommendations: judge.recommendations || []
  };
}

function validateIdea(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw inputError('Request body must be a JSON object.');
  }
  const idea = typeof body.idea === 'string' ? body.idea.trim() : '';
  const category = typeof body.category === 'string' && body.category.trim() ? body.category.trim() : 'General';
  const context = typeof body.context === 'string' ? body.context.trim() : '';
  if (!idea) throw inputError('An idea is required.');
  if (idea.length > 4000) throw inputError('The idea cannot exceed 4000 characters.');
  if (category.length > 80) throw inputError('The category cannot exceed 80 characters.');
  if (context.length > 6000) throw inputError('The context cannot exceed 6000 characters.');
  return { idea, category, context };
}

function validateArgument(value, label) {
  const argument = typeof value === 'string' ? value.trim()
    : value && typeof value === 'object' && typeof value.content === 'string' ? value.content.trim() : '';
  if (!argument) throw inputError(`${label} is required.`);
  if (argument.length > 8000) throw inputError(`${label} cannot exceed 8000 characters.`);
  return argument;
}

function inputError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
