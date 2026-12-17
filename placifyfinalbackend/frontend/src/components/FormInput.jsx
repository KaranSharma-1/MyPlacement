import './Feedback.css';
import Icon from './Icon';

// One reusable form field: label + input/select/textarea + error message.
// `as` picks the control. Any other prop (type, value, onChange, onBlur,
// min, step, rows...) is passed straight to the control through ...rest.
export default function FormInput({
  label,
  name,
  icon,
  as = 'input',
  options = [],
  placeholder,
  error,
  groupStyle,
  ...rest
}) {
  const hasError = Boolean(error);

  const fieldProps = {
    id: name,
    name,
    placeholder,
    'aria-invalid': hasError,
    'aria-describedby': hasError ? `${name}-error` : undefined,
    className: `${as === 'textarea' ? 'textarea-input' : ''} ${hasError ? 'error' : ''}`.trim(),
    ...rest
  };

  let control;
  if (as === 'select') {
    control = (
      <select {...fieldProps}>
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    );
  } else if (as === 'textarea') {
    control = <textarea {...fieldProps}></textarea>;
  } else {
    control = <input {...fieldProps} />;
  }

  return (
    <div className="form-group" style={groupStyle}>
      <label htmlFor={name}>{label}</label>
      <div className="input-wrapper">
        {icon && (
          <span className="input-icon">
            <Icon name={icon} />
          </span>
        )}
        {control}
      </div>
      {/* Always rendered (empty when valid) so it reserves its space: showing an error never shifts the layout,
          which would otherwise move the Save button out from under the mouse mid-click. */}
      <span id={`${name}-error`} className="error-text">
        {error}
      </span>
    </div>
  );
}
