import './Feedback.css';

// Small spinner with an optional label, shown while an async call is running.
export default function Loader({ text = 'Loading...' }) {
  return (
    <span className="loader">
      <span className="loader-spinner"></span>
      {text}
    </span>
  );
}
