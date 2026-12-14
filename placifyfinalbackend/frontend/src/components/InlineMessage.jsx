import './InlineMessage.css';

// A small message shown inside the page (instead of a blocking alert()).
// type: 'success' | 'error' | 'info' — only changes the colour.
function InlineMessage({ type = 'success', children }) {
  return (
    <div
      className={`inline-message inline-message-${type}`}
      role={type === 'error' ? 'alert' : 'status'}
    >
      {children}
    </div>
  );
}

export default InlineMessage;
