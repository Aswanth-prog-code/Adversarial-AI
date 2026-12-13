import { useState } from 'react';
import { ArrowRight, Brain, Lightbulb, ShieldAlert, Sparkles } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';

const categories = ['Business', 'Technology', 'Product', 'Social impact', 'Other'];

export default function ThinkHome() {
  const [form, setForm] = useState({ idea: '', category: 'Business', context: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post('/think/challenge', form);
      navigate(`/think/results/${data.id}`);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="page-stack think-page">
      <section className="think-hero">
        <div className="think-hero-icon"><Brain size={29} /></div>
        <div><span className="product-overline">ADVERSA THINK</span><h2>Challenge Every Idea.</h2>
          <p>Explore the strongest case for an idea, challenge its assumptions, and get a balanced verdict.</p></div>
      </section>

      <div className="think-workflow" aria-label="Think workflow">
        <Link to="/think/creator"><span>01</span><Sparkles size={17} /><strong>Creator</strong><small>Build the case for</small></Link>
        <Link to="/think/challenger"><span>02</span><ShieldAlert size={17} /><strong>Challenger</strong><small>Test assumptions</small></Link>
        <Link to="/think/judge"><span>03</span><Brain size={17} /><strong>Judge</strong><small>Weigh both sides</small></Link>
      </div>

      <form className="think-form panel" onSubmit={submit}>
        <div className="panel-header"><div><h3>Submit an idea</h3><p>All three perspectives will be considered in one analysis.</p></div><Lightbulb size={19} className="think-muted-icon" /></div>
        <div className="think-form-body">
          {error && <ErrorMessage message={error} />}
          <label className="field"><span>Your idea <b className="required">*</b></span>
            <textarea required maxLength={4000} rows={5} value={form.idea} placeholder="What are you thinking about building or changing?" onChange={event => setForm({ ...form, idea: event.target.value })} />
            <small>{form.idea.length}/4000 characters</small>
          </label>
          <div className="think-form-grid">
            <label className="field"><span>Category</span>
              <select value={form.category} onChange={event => setForm({ ...form, category: event.target.value })}>
                {categories.map(category => <option key={category}>{category}</option>)}
              </select>
            </label>
            <label className="field"><span>Additional context <small>Optional</small></span>
              <textarea maxLength={6000} rows={3} value={form.context} placeholder="Audience, constraints, evidence, or goals" onChange={event => setForm({ ...form, context: event.target.value })} />
              <small>{form.context.length}/6000 characters</small>
            </label>
          </div>
          <div className="think-form-footer">
            <span>When Gemini is not configured, the result is explicitly labelled as a deterministic demo.</span>
            <button type="submit" className="button button-primary" disabled={busy || !form.idea.trim()}>{busy ? 'Evaluating…' : 'Challenge this idea'} <ArrowRight size={16} /></button>
          </div>
        </div>
      </form>
    </div>
  );
}
