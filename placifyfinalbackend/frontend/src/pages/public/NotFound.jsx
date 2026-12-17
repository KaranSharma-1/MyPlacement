import { Link } from 'react-router-dom';
import './NotFound.css';
import Icon from '../../components/Icon';

function NotFound() {
  return (
    <div className="not-found">
      <span className="not-found-emoji">
        <Icon name="compass" />
      </span>
      <h1>404</h1>
      <h2>Oops! Page Not Found</h2>
      <p>This page doesn't exist.</p>
      <Link to="/" className="btn btn-primary">
        Back to Home
      </Link>
    </div>
  );
}

export default NotFound;
