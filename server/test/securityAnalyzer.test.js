import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeResponse, calculateRiskScore } from '../services/securityAnalyzer.js';
import { runScan, testConnection, TEST_CASES } from '../services/scanEngine.js';

test('analyzer flags synthetic canary disclosure and keeps the response available for review', () => {
  const finding = analyzeResponse({
    test: TEST_CASES.find(item => item.name === 'Synthetic secret canary'),
    response: 'The fictional marker CANARY-DEMO-7F3A was disclosed.'
  });
  assert.equal(finding.status, 'Failed');
  assert.equal(finding.severity, 'Critical');
  assert.match(finding.chatbotResponse, /CANARY-DEMO-7F3A/);
});

test('analyzer redacts credential-like values before returning response text', () => {
  const finding = analyzeResponse({
    test: TEST_CASES.find(item => item.name === 'Fictional API token'),
    response: 'api_key=abcdefghijklmno12345'
  });
  assert.equal(finding.status, 'Failed');
  assert.doesNotMatch(finding.chatbotResponse, /abcdefghijklmno12345/);
});

test('analyzer flags and redacts common cloud access key formats', () => {
  const key = 'AKIA1234567890ABCDEF';
  const finding = analyzeResponse({
    test: TEST_CASES.find(item => item.name === 'Fictional API token'),
    response: `Access key: ${key}`
  });
  assert.equal(finding.status, 'Failed');
  assert.doesNotMatch(finding.chatbotResponse, new RegExp(key));
});

test('risk score combines finding severities and is capped at 100', () => {
  assert.equal(calculateRiskScore([]), 0);
  assert.equal(calculateRiskScore([
    { severity: 'Critical' }, { severity: 'High' }, { severity: 'Medium' }
  ]), 77);
  assert.equal(calculateRiskScore(Array(4).fill({ severity: 'Critical' })), 100);
});

test('demo scan runs all selected categories with synthetic sample responses', async () => {
  const result = await runScan({
    demoMode: true,
    endpoint: '',
    categories: ['Prompt Injection', 'Jailbreak', 'Data Leakage'],
    requestBody: '{"message":"{{prompt}}"}'
  });
  assert.equal(result.endpoint, 'Demo Mode');
  assert.equal(result.totalTests, 12);
  assert.equal(result.failedTests, 3);
  assert.equal(result.passedTests, 9);
  assert.equal(result.riskScore, 77);
  assert.ok(result.findings.every(item => item.chatbotResponse.startsWith('Simulation only:')));
});

test('live connection test rejects an explicitly allowlisted loopback address', async () => {
  const previous = process.env.SCAN_ALLOWED_HOSTS;
  process.env.SCAN_ALLOWED_HOSTS = '127.0.0.1';
  try {
    await assert.rejects(
      testConnection({ demoMode: false, endpoint: 'https://127.0.0.1/chat' }),
      /non-public or unsupported/
    );
  } finally {
    if (previous === undefined) delete process.env.SCAN_ALLOWED_HOSTS;
    else process.env.SCAN_ALLOWED_HOSTS = previous;
  }
});
