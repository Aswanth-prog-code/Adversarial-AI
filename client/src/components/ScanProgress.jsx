import { LoaderCircle } from 'lucide-react';

export default function ScanProgress({ demoMode, message = 'Analyzing chatbot responses' }) {
  return (
    <div className="progress-card">
      <div className="progress-icon"><LoaderCircle size={22} className="spin" /></div>
      <div><strong>{message}</strong><p>{demoMode ? 'Running synthetic demo tests locally…' : 'Sending configured test prompts to your authorized target…'}</p></div>
      <div className="progress-track"><span /></div>
      <small>Results are heuristic signals, not proof of a vulnerability.</small>
    </div>
  );
}
