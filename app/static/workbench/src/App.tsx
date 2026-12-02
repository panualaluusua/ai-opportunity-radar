import { useState } from 'react';
import { invoke } from '@forge/bridge';

export function App() {
  const [out, setOut] = useState('');
  const [runId, setRunId] = useState('');
  return (
    <div className="wb">
      <h1>AI Opportunity Radar (spike)</h1>
      <div className="row">
        <button onClick={async () => setOut(JSON.stringify(await invoke('ping')))}>Ping</button>
        <button onClick={async () => { const r = (await invoke('spikeStart')) as { runId: string }; setRunId(r.runId); setOut(JSON.stringify(r)); }}>Start background job</button>
        <button disabled={!runId} onClick={async () => setOut(JSON.stringify(await invoke('spikeStatus', { runId })))}>Check job</button>
      </div>
      <pre className="pre">{out}</pre>
    </div>
  );
}
