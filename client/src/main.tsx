import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './components/App';
import './styles/styles.css';
class ErrorBoundary extends React.Component<{
    children: React.ReactNode;
}, {
    error: boolean;
}> {
    state = { error: false };
    static getDerivedStateFromError() { return { error: true }; }
    render() { return this.state.error ? <main className="fatal"><h1>Something interrupted the workspace.</h1><p>Your saved records have not been removed. Reload the page to try again.</p><button onClick={() => location.reload()}>Reload workspace</button></main> : this.props.children; }
}
ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><ErrorBoundary><App /></ErrorBoundary></React.StrictMode>);
