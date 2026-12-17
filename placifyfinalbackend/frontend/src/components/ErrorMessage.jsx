import './Feedback.css';
import Icon from './Icon';

// Shows what went wrong. If `onRetry` is passed, a Retry button runs the same action again.
export default function ErrorMessage({ message, onRetry }) {
  return (
    <div className="error-message" role="alert">
      <span>
        <Icon name="warning" /> {message}
      </span>
      {onRetry && (
        <button type="button" className="retry-btn" onClick={onRetry}>
          Retry
        </button>
      )}
    </div>
  );
}
