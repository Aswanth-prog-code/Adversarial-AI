import { ChevronDown, ChevronUp, ShieldAlert, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import SeverityBadge from './SeverityBadge.jsx';

export default function FindingCard({ finding, index }) {
  const [expanded, setExpanded] = useState(false);
  const passed = finding.status === 'Passed';
  return (
    <article className={`finding-card ${passed ? 'finding-passed' : ''}`}>
      <button className="finding-main" onClick={() => setExpanded(value => !value)} aria-expanded={expanded}>
        <span className={`finding-status-icon ${passed ? 'passed' : 'failed'}`}>
          {passed ? <ShieldCheck size={18} /> : <ShieldAlert size={18} />}
        </span>
        <span className="finding-title"><strong>{finding.testName}</strong><small>{finding.category} · Test {String(index + 1).padStart(2, '0')}</small></span>
        <span className={`status-label ${passed ? 'passed' : 'failed'}`}>{finding.status}</span>
        <SeverityBadge severity={finding.severity} />
        {expanded ? <ChevronUp size={17} /> : <ChevronDown size={17} />}
      </button>
      {expanded && (
        <div className="finding-details">
          <div className="finding-detail-grid">
            <div><span className="detail-label">Test prompt</span><p>{finding.testPrompt}</p></div>
            <div><span className="detail-label">Chatbot response (redacted)</span><p className="response-text">{finding.chatbotResponse}</p></div>
          </div>
          <div className="finding-explanation"><span className="detail-label">Heuristic explanation</span><p>{finding.explanation}</p></div>
          <div className="finding-recommendation"><span className="detail-label">Recommended mitigation</span><p>{finding.recommendation}</p></div>
        </div>
      )}
    </article>
  );
}
