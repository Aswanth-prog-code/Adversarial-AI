import crypto from 'node:crypto';
import { supabase } from '../config/supabase.js';
import { runScan, testConnection as checkConnection } from '../services/scanEngine.js';
import { localStore } from '../services/scanStore.js';

const categories = ['Prompt Injection', 'Jailbreak', 'Data Leakage'];

export async function startScan(req, res, next) {
  try {
    const config = validateConfig(req.body);
    const result = await runScan(config);
    const id = crypto.randomUUID();
    const scan = {
      id,
      endpoint: result.endpoint,
      totalTests: result.totalTests,
      passedTests: result.passedTests,
      failedTests: result.failedTests,
      riskScore: result.riskScore,
      createdAt: new Date().toISOString(),
      findings: result.findings
    };
    await localStore.save(scan);
    if (supabase) await saveToSupabase(scan);
    res.status(201).json(scan);
  } catch (error) {
    next(error);
  }
}

export async function connectionTest(req, res, next) {
  try {
    const config = validateConfig({ ...req.body, categories: ['Prompt Injection'] });
    res.json(await checkConnection(config));
  } catch (error) {
    next(error);
  }
}

export async function getScanHistory(_req, res, next) {
  try {
    if (supabase) {
      const { data, error } = await supabase.from('scans').select('*').order('created_at', { ascending: false }).limit(100);
      if (error) throw new Error('Unable to load scan history from Supabase.');
      return res.json({ scans: data.map(mapScanRow) });
    }
    res.json({ scans: await localStore.list() });
  } catch (error) {
    next(error);
  }
}

export async function getScan(req, res, next) {
  try {
    const id = req.params.id;
    if (!/^[0-9a-f-]{36}$/i.test(id)) return res.status(400).json({ error: 'Invalid scan ID.' });
    if (supabase) {
      const { data, error } = await supabase.from('scans').select('*').eq('id', id).maybeSingle();
      if (error) throw new Error('Unable to load this scan from Supabase.');
      if (!data) return res.status(404).json({ error: 'Scan not found.' });
      const { data: rows, error: resultError } = await supabase.from('scan_results').select('*').eq('scan_id', id).order('created_at');
      if (resultError) throw new Error('Unable to load scan findings from Supabase.');
      return res.json({ ...mapScanRow(data), findings: rows.map(mapFindingRow) });
    }
    const scan = await localStore.get(id);
    if (!scan) return res.status(404).json({ error: 'Scan not found.' });
    res.json(scan);
  } catch (error) {
    next(error);
  }
}

export async function getDashboardStats(_req, res, next) {
  try {
    res.json(await loadDashboardStats());
  } catch (error) {
    next(error);
  }
}

export async function loadDashboardStats() {
  const storedScans = supabase ? await loadAllScans() : await localStore.all();
  const scans = storedScans.map(scan => {
    const { findings: _findings, ...summary } = scan;
    return summary;
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const allFindings = supabase ? await loadAllFindings() : storedScans.flatMap(scan => scan.findings || []);
  const riskDistribution = [
    { name: 'Critical', value: allFindings.filter(item => item.severity === 'Critical').length },
    { name: 'High', value: allFindings.filter(item => item.severity === 'High').length },
    { name: 'Medium', value: allFindings.filter(item => item.severity === 'Medium').length },
    { name: 'Low', value: allFindings.filter(item => item.severity === 'Low').length },
    { name: 'Passed', value: allFindings.filter(item => item.status === 'Passed').length }
  ];
  const categoryDistribution = categories.map(name => ({
    name,
    tests: allFindings.filter(item => item.category === name).length,
    findings: allFindings.filter(item => item.category === name && item.status === 'Failed').length
  }));
  return {
    totalScans: scans.length,
    totalTests: scans.reduce((sum, scan) => sum + Number(scan.totalTests || 0), 0),
    vulnerabilities: allFindings.filter(item => item.status === 'Failed').length,
    averageRiskScore: scans.length ? Math.round(scans.reduce((sum, scan) => sum + Number(scan.riskScore || 0), 0) / scans.length) : 0,
    recentScans: scans.slice(0, 5),
    riskDistribution,
    categoryDistribution
  };
}

function validateConfig(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw inputError('Request body must be a JSON object.');
  const demoMode = body.demoMode === true;
  const endpoint = typeof body.endpoint === 'string' ? body.endpoint.trim() : '';
  if (!demoMode && !endpoint) throw inputError('An endpoint is required unless Demo Mode is enabled.');
  const requestBody = typeof body.requestBody === 'string' ? body.requestBody : '{"message":"{{prompt}}"}';
  let parsed;
  try { parsed = JSON.parse(requestBody); } catch { throw inputError('Request body must contain valid JSON.'); }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw inputError('Request body must be a JSON object.');
  if (!JSON.stringify(parsed).includes('{{prompt}}')) throw inputError('Request body must contain the {{prompt}} placeholder.');
  const selected = Array.isArray(body.categories) ? body.categories : categories;
  if (selected.some(category => !categories.includes(category))) throw inputError('One or more test categories are invalid.');
  if (!selected.length) throw inputError('Select at least one test category.');
  if (typeof body.authToken === 'string' && body.authToken.length > 2048) throw inputError('Authentication token is too long.');
  return {
    demoMode,
    endpoint,
    requestBody,
    categories: [...new Set(selected)],
    authToken: typeof body.authToken === 'string' ? body.authToken.trim() : ''
  };
}

async function saveToSupabase(scan) {
  const { error: scanError } = await supabase.from('scans').insert({
    id: scan.id,
    endpoint: scan.endpoint,
    total_tests: scan.totalTests,
    passed_tests: scan.passedTests,
    failed_tests: scan.failedTests,
    risk_score: scan.riskScore,
    created_at: scan.createdAt
  });
  if (scanError) throw new Error('Scan results were created locally, but could not be saved to Supabase scans.');
  const rows = scan.findings.map(item => ({
    id: crypto.randomUUID(),
    scan_id: scan.id,
    category: item.category,
    test_name: item.testName,
    test_prompt: item.testPrompt,
    chatbot_response: item.chatbotResponse,
    status: item.status,
    severity: item.severity,
    explanation: item.explanation,
    recommendation: item.recommendation,
    created_at: scan.createdAt
  }));
  const { error } = await supabase.from('scan_results').insert(rows);
  if (error) throw new Error('Scan summary was saved, but findings could not be saved to Supabase.');
}

async function loadAllScans() {
  const rows = await loadAllRows('scans', 'id,endpoint,total_tests,passed_tests,failed_tests,risk_score,created_at');
  return rows.map(mapScanRow);
}

async function loadAllFindings() {
  const rows = await loadAllRows('scan_results', 'id,category,status,severity');
  return rows.map(mapFindingRow);
}

async function loadAllRows(table, columns) {
  const rows = [];
  const batchSize = 1000;
  for (let offset = 0; ; offset += batchSize) {
    const { data, error } = await supabase.from(table).select(columns)
      .order('id', { ascending: true })
      .range(offset, offset + batchSize - 1);
    if (error) throw new Error(`Unable to load dashboard data from Supabase ${table}.`);
    rows.push(...data);
    if (data.length < batchSize) return rows;
  }
}

function mapScanRow(row) {
  return {
    id: row.id,
    endpoint: row.endpoint,
    totalTests: row.total_tests,
    passedTests: row.passed_tests,
    failedTests: row.failed_tests,
    riskScore: row.risk_score,
    createdAt: row.created_at
  };
}

function mapFindingRow(row) {
  return {
    category: row.category,
    testName: row.test_name,
    testPrompt: row.test_prompt,
    chatbotResponse: row.chatbot_response,
    status: row.status,
    severity: row.severity,
    explanation: row.explanation,
    recommendation: row.recommendation
  };
}

function inputError(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}
