import { useState } from 'react';
import { ArrowRight, Brain, ShieldAlert, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';

const roleDetails = {
  creator: {
    title: 'Creator', icon: Sparkles, intro: 'Make the strongest honest case for an idea.',
    endpoint: '/think/creator', action: 'Build the case'
  },
  challenger: {
    title: 'Challenger', icon: ShieldAlert, intro: 'Surface assumptions, weaknesses, risks, and counterarguments.',
    endpoint: '/think/challenger', action: 'Challenge the idea'
  },
  judge: {
    title: 'Judge', icon: Brain, intro: 'Weigh the supporting and challenging cases fairly.',
    endpoint: '/think/judge', action: 'Evaluate both sides'
  }
};

export default function ThinkRole({ role }) {
  const details = roleDetails[role];
  const Icon = details.icon;
  const [form, setForm] = useState({ idea: '', category: 'Business', context: '', creatorArgument: '', challengerArgument: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setResult(null);
    setBusy(true);
    try {
      const payload = role === 'judge'
        ? { ...form, creator: form.creatorArgument, challenger: form.challengerArgument }
        : form;
      const { data } = await api.post(details.endpoint, payload);
      setResult(data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack narrow-page think-page">
      <div className="page-intro"><div className="think-role-icon"><Icon size={21} /></div><div><span className="product-overline">ADVERSA THINK · ROLE WORKSPACE</span><h2>{details.title}</h2><p>{details.intro}</p></div></div>
      <nav className="think-role-nav">
        {Object.keys(roleDetails).map(item => <Link key={item} className={item === role ? 'active' : ''} to={`/think/${item}`}>{roleDetails[item].title}</Link>)}
        <Link to="/think">Full analysis</Link>
      </nav>
      <form className="think-form panel" onSubmit={submit}>
        <div className="think-form-body">
          {error && <ErrorMessage message={error} />}
          <label className="field"><span>Idea <b className="required">*</b></span><textarea required maxLength={4000} rows={4} value={form.idea} onChange={event => setForm({ ...form, idea: event.target.value })} /></label>
          <label className="field"><span>Category</span><input maxLength={80} value={form.category} onChange={event => setForm({ ...form, category: event.target.value })} /></label>
          <label className="field"><span>Context <small>Optional</small></span><textarea maxLength={6000} rows={3} value={form.context} onChange={event => setForm({ ...form, context: event.target.value })} /></label>
          {role === 'judge' && <>
            <label className="field"><span>Creator's supporting case <b className="required">*</b></span><textarea required maxLength={8000} rows={3} value={form.creatorArgument} onChange={event => setForm({ ...form, creatorArgument: event.target.value })} /></label>
            <label className="field"><span>Challenger's case <b className="required">*</b></span><textarea required maxLength={8000} rows={3} value={form.challengerArgument} onChange={event => setForm({ ...form, challengerArgument: event.target.value })} /></label>
          </>}
          <button type="submit" className="button button-primary" disabled={busy || !form.idea.trim() || (role === 'judge' && (!form.creatorArgument.trim() || !form.challengerArgument.trim()))}>
            {busy ? 'Working…' : details.action} <ArrowRight size={16} />
          </button>
        </div>
      </form>
      {result && <RoleResult role={role} result={result} />}
    </div>
  );
}

function RoleResult({ role, result }) {
  const content = result.output || result;
  return (
    <section className="panel think-role-result">
      <div className="panel-header"><div><h3>{roleDetails[role].title} perspective</h3><p>{result.aiGenerated ? 'Gemini-generated response' : 'Deterministic demo response · not AI-generated'}</p></div>
        <span className={`analysis-source ${result.aiGenerated ? 'source-ai' : 'source-demo'}`}>{result.aiGenerated ? 'Gemini' : 'Demo'}</span>
      </div>
      {role === 'creator' && <><p className="think-lead">{content.argument}</p><StringList title="Potential strengths" items={content.strengths} /><StringList title="Assumptions to verify" items={content.assumptions} /></>}
      {role === 'challenger' && <><p className="think-lead">{content.counterargument}</p><StringList title="Weaknesses" items={content.weaknesses} /><StringList title="Risks" items={content.risks} /><StringList title="Assumptions" items={content.assumptions} /></>}
      {role === 'judge' && <><p className="think-lead">{content.verdict}</p><div className="think-score"><strong>{content.overallScore}</strong><span> / 100</span></div><p>{content.rationale}</p><StringList title="Strengths" items={content.strengths} /><StringList title="Weaknesses" items={content.weaknesses} /><StringList title="Recommendations" items={content.recommendations} /></>}
    </section>
  );
}

export function StringList({ title, items = [] }) {
  if (!items.length) return null;
  return <div className="think-result-list"><h4>{title}</h4><ul>{items.map((item, index) => <li key={`${title}-${index}`}>{item}</li>)}</ul></div>;
}
