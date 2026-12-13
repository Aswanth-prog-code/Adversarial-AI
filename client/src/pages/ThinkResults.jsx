import { useEffect, useState } from 'react';
import { ArrowLeft, Brain, Download, Sparkles } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../services/api.js';
import ErrorMessage from '../components/ErrorMessage.jsx';
import LoadingSpinner from '../components/LoadingSpinner.jsx';
import { formatDate } from '../components/RecentScans.jsx';
import { StringList } from './ThinkRole.jsx';

export default function ThinkResults() {
  const { id } = useParams();
  const [analysis, setAnalysis] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get(`/think/${id}`).then(({ data }) => { if (active) setAnalysis(data); })
      .catch(requestError => { if (active) setError(getErrorMessage(requestError)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [id]);

  if (loading) return <LoadingSpinner label="Loading Think analysis…" />;
  if (error) return <div className="page-stack"><ErrorMessage message={error} /><Link to="/think" className="button button-secondary">Back to Adversa Think</Link></div>;
  if (!analysis) return null;
  const { creator, challenger, judge } = analysis.arguments || {};

  return (
    <div className="page-stack think-page">
      <div className="results-toolbar"><Link to="/think" className="back-link"><ArrowLeft size={16} /> Adversa Think</Link><button className="button button-secondary" onClick={() => window.print()}><Download size={15} /> Print analysis</button></div>
      <section className="think-result-hero">
        <div className="think-result-heading"><span className="product-overline">ADVERSA THINK · {analysis.category}</span><h2>{analysis.idea}</h2><p>Analysis saved {formatDate(analysis.createdAt)}</p></div>
        <div className="think-score"><strong>{analysis.overallScore}</strong><span> / 100</span></div>
      </section>
      {!analysis.aiGenerated && <div className="think-demo-notice"><Sparkles size={16} /><span><b>Deterministic demo response — not AI-generated.</b> Configure the server-side Gemini key to enable Gemini reasoning.</span></div>}
      {analysis.aiGenerated && <div className="think-ai-notice"><Sparkles size={16} /><span>Analysis generated with Gemini.</span></div>}
      <section className="panel think-verdict">
        <div className="panel-header"><div><h3>Judge's verdict</h3><p>Balanced assessment of the idea and both perspectives</p></div><Brain size={19} className="think-muted-icon" /></div>
        <div className="think-verdict-body"><h4>{judge?.verdict || analysis.verdict}</h4><p>{judge?.rationale}</p><StringList title="Recommendations" items={judge?.recommendations} /></div>
      </section>
      <section className="think-perspectives">
        <article className="panel think-perspective"><div className="panel-header"><div><span className="product-overline">01 · CREATOR</span><h3>Strongest case for</h3></div></div><div className="think-perspective-body"><p>{creator?.argument}</p><StringList title="Strengths" items={creator?.strengths} /><StringList title="Assumptions" items={creator?.assumptions} /></div></article>
        <article className="panel think-perspective"><div className="panel-header"><div><span className="product-overline">02 · CHALLENGER</span><h3>What to question</h3></div></div><div className="think-perspective-body"><p>{challenger?.counterargument}</p><StringList title="Weaknesses" items={challenger?.weaknesses} /><StringList title="Risks" items={challenger?.risks} /><StringList title="Assumptions" items={challenger?.assumptions} /></div></article>
      </section>
      <section className="panel"><div className="panel-header"><div><h3>Judge's detailed assessment</h3><p>Strengths and weaknesses considered together</p></div></div><div className="think-perspectives-body"><StringList title="Strengths" items={judge?.strengths} /><StringList title="Weaknesses" items={judge?.weaknesses} /></div></section>
    </div>
  );
}
