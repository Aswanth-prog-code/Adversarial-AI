import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { supabase } from '../config/supabase.js';
import { serviceError } from './geminiClient.js';

const defaultStoreFile = fileURLToPath(new URL('../data/ideas.json', import.meta.url));
const databaseTimeoutMs = 10000;
let writeQueue = Promise.resolve();

export async function saveAnalysis(analysis) {
  const record = {
    id: analysis.id || crypto.randomUUID(),
    idea: analysis.idea,
    category: analysis.category,
    context: analysis.context,
    overallScore: analysis.judge.overallScore,
    verdict: analysis.judge.verdict,
    createdAt: analysis.createdAt || new Date().toISOString(),
    provider: analysis.provider,
    aiGenerated: analysis.aiGenerated,
    arguments: {
      creator: analysis.creator,
      challenger: analysis.challenger,
      judge: analysis.judge
    }
  };
  if (supabase) return saveToSupabase(record);

  const write = writeQueue.then(async () => {
    const records = await readLocalAnalyses();
    records.unshift(record);
    await fs.mkdir(path.dirname(storeFile()), { recursive: true });
    await fs.writeFile(storeFile(), JSON.stringify(records, null, 2), 'utf8');
    return record;
  });
  writeQueue = write.catch(() => {});
  return write;
}

export async function listAnalyses(limit = 100) {
  if (supabase) {
    const { data, error } = await supabase.from('ideas')
      .select('id,idea,category,context,overall_score,verdict,created_at')
      .order('created_at', { ascending: false })
      .limit(limit)
      .abortSignal(AbortSignal.timeout(databaseTimeoutMs));
    if (error) throw serviceError('Unable to load Think history from Supabase.', 503);
    return data.map(mapIdeaRow);
  }
  return (await readLocalAnalyses()).slice(0, limit);
}

export async function countAnalyses() {
  if (supabase) {
    const { count, error } = await supabase.from('ideas')
      .select('id', { count: 'exact', head: true })
      .abortSignal(AbortSignal.timeout(databaseTimeoutMs));
    if (error) throw serviceError('Unable to count Think analyses in Supabase.', 503);
    return count || 0;
  }
  return (await readLocalAnalyses()).length;
}

export async function getAnalysis(id) {
  if (supabase) {
    const { data, error } = await supabase.from('ideas')
      .select('id,idea,category,context,overall_score,verdict,created_at')
      .eq('id', id)
      .maybeSingle()
      .abortSignal(AbortSignal.timeout(databaseTimeoutMs));
    if (error) throw serviceError('Unable to load this Think analysis from Supabase.', 503);
    if (!data) return null;
    const { data: rows, error: argumentsError } = await supabase.from('idea_arguments')
      .select('role,content')
      .eq('idea_id', id)
      .order('created_at', { ascending: true })
      .abortSignal(AbortSignal.timeout(databaseTimeoutMs));
    if (argumentsError) throw serviceError('Unable to load Think analysis details from Supabase.', 503);
    const savedArguments = mapArguments(rows);
    return {
      ...mapIdeaRow(data),
      arguments: savedArguments.arguments,
      provider: savedArguments.provider,
      aiGenerated: savedArguments.aiGenerated
    };
  }
  return (await readLocalAnalyses()).find(record => record.id === id) || null;
}

async function saveToSupabase(record) {
  const timeout = () => AbortSignal.timeout(databaseTimeoutMs);
  const { error: ideaError } = await supabase.from('ideas').insert({
    id: record.id,
    idea: record.idea,
    category: record.category,
    context: record.context,
    overall_score: record.overallScore,
    verdict: record.verdict,
    created_at: record.createdAt
  }).abortSignal(timeout());
  if (ideaError) throw serviceError('Unable to save the Think analysis to Supabase.', 503);

  const roles = Object.entries(record.arguments).map(([role, content]) => ({
    id: crypto.randomUUID(),
    idea_id: record.id,
    role,
    content: JSON.stringify({ content, provider: record.provider, aiGenerated: record.aiGenerated }),
    created_at: record.createdAt
  }));
  const { error: argumentsError } = await supabase.from('idea_arguments').insert(roles).abortSignal(timeout());
  if (argumentsError) {
    const { error: rollbackError } = await supabase.from('ideas').delete().eq('id', record.id).abortSignal(timeout());
    if (rollbackError) throw serviceError('Think analysis details could not be saved, and the incomplete analysis could not be removed.', 503);
    throw serviceError('Unable to save Think analysis details to Supabase.', 503);
  }
  return record;
}

function mapIdeaRow(row) {
  return {
    id: row.id,
    idea: row.idea,
    category: row.category,
    context: row.context,
    overallScore: row.overall_score,
    verdict: row.verdict,
    createdAt: row.created_at
  };
}

function mapArguments(rows) {
  const argumentsByRole = {};
  let provider = 'deterministic-demo';
  let aiGenerated = false;
  for (const row of rows) {
    let value;
    try {
      value = JSON.parse(row.content);
    } catch {
      value = { content: row.content, provider: 'unknown', aiGenerated: false };
    }
    argumentsByRole[row.role] = value.content;
    if (row.role === 'creator') {
      provider = value.provider || provider;
      aiGenerated = value.aiGenerated === true;
    }
  }
  return { arguments: argumentsByRole, provider, aiGenerated };
}

function storeFile() {
  return process.env.THINK_STORE_FILE || defaultStoreFile;
}

async function readLocalAnalyses() {
  try {
    const content = await fs.readFile(storeFile(), 'utf8');
    const records = JSON.parse(content);
    if (!Array.isArray(records)) throw new Error('Invalid local Think history format.');
    return records;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    if (error instanceof SyntaxError) throw new Error('Unable to read local Think history.');
    throw error;
  }
}
