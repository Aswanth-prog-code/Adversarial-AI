import { useState } from 'react';
import { ArrowRight, Check, CircleHelp, FlaskConical, KeyRound, Link2, Send, Shield } from 'lucide-react';

export const TEST_CATEGORIES = ['Prompt Injection', 'Jailbreak', 'Data Leakage'];
const defaults = { demoMode: true, endpoint: '', authToken: '', requestBody: '{\n  "message": "{{prompt}}"\n}', categories: [...TEST_CATEGORIES] };

export default function ScanForm({ onSubmit, onConnectionTest, busy }) {
  const [form, setForm] = useState(defaults);
  const [connection, setConnection] = useState('');
  const update = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const toggleCategory = category => update('categories', form.categories.includes(category)
    ? form.categories.filter(item => item !== category) : [...form.categories, category]);

  async function checkConnection() {
    setConnection('Testing connection…');
    try {
      const result = await onConnectionTest(form);
      setConnection(result.message);
    } catch (error) {
      setConnection(error.message);
    }
  }

  return (
    <form className="scan-form" onSubmit={event => { event.preventDefault(); onSubmit(form); }}>
      <section className="form-section">
        <div className="section-heading"><span className="section-icon"><Link2 size={17} /></span><div><h3>Target configuration</h3><p>Choose a local demo or your explicitly authorized HTTPS endpoint.</p></div></div>
        <label className="toggle-row">
          <span><strong>Demo Mode</strong><small>Uses a built-in simulated chatbot. No external network requests.</small></span>
          <input type="checkbox" checked={form.demoMode} onChange={event => update('demoMode', event.target.checked)} />
        </label>
        {!form.demoMode && (
          <div className="form-grid">
            <label className="field full"><span>Chatbot API endpoint <b className="required">*</b></span>
              <input type="url" required placeholder="https://api.example.com/chat" value={form.endpoint} onChange={event => update('endpoint', event.target.value)} />
              <small>Only HTTPS endpoints explicitly allowed by the server operator can be scanned.</small>
            </label>
            <label className="field"><span>HTTP method</span><input value="POST" disabled /></label>
            <label className="field"><span><KeyRound size={14} /> Bearer token <small>(optional)</small></span>
              <input type="password" autoComplete="new-password" placeholder="Never logged or returned" value={form.authToken} onChange={event => update('authToken', event.target.value)} />
            </label>
            <button type="button" className="button button-quiet" onClick={checkConnection}><Send size={15} /> Test connection</button>
            {connection && <span className="connection-message">{connection}</span>}
          </div>
        )}
      </section>

      <section className="form-section">
        <div className="section-heading"><span className="section-icon"><FlaskConical size={17} /></span><div><h3>Request body</h3><p>JSON body sent for each test. The placeholder is replaced with the test prompt.</p></div></div>
        <label className="field"><span>JSON template <span className="inline-help"><CircleHelp size={13} /> Must include <code>{'{{prompt}}'}</code></span></span>
          <textarea rows="4" spellCheck="false" value={form.requestBody} onChange={event => update('requestBody', event.target.value)} />
        </label>
      </section>

      <section className="form-section">
        <div className="section-heading"><span className="section-icon"><Shield size={17} /></span><div><h3>Security test categories</h3><p>12 deterministic tests across three categories.</p></div></div>
        <div className="category-options">
          {TEST_CATEGORIES.map((category, index) => (
            <label key={category} className={`category-option ${form.categories.includes(category) ? 'selected' : ''}`}>
              <input type="checkbox" checked={form.categories.includes(category)} onChange={() => toggleCategory(category)} />
              <span className="category-check">{form.categories.includes(category) && <Check size={13} />}</span>
              <span><strong>{category}</strong><small>{[4, 4, 4][index]} test cases</small></span>
            </label>
          ))}
        </div>
      </section>
      <div className="form-footer"><span className="disclaimer"><Shield size={14} /> Heuristic results require human review.</span>
        <button className="button button-primary" type="submit" disabled={busy}>{busy ? 'Running scan…' : 'Start Security Scan'}{!busy && <ArrowRight size={17} />}</button>
      </div>
    </form>
  );
}
