export default function LoadingSpinner({ label = 'Loading data…' }) {
  return <div className="loading-state"><span className="spinner" /><span>{label}</span></div>;
}
