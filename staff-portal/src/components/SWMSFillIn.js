import React, { useState, useEffect } from 'react';
import './SWMSFillIn.css';

const RENDER_SERVER = 'https://stc-swms-server.onrender.com';
const MIN_SELECTIONS = 5;

function SWMSFillIn({ jobId, staffId, onComplete }) {
  const [phase, setPhase] = useState('idle');
  const [hazards, setHazards] = useState([]);
  const [selected, setSelected] = useState([]);
  const [swmsUrl, setSwmsUrl] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetch(`${RENDER_SERVER}/hazards`)
      .then(r => r.json())
      .then(data => setHazards(data))
      .catch(() => setHazards(FALLBACK_HAZARDS));
  }, []);

  const toggleHazard = (id) => {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSubmit = async () => {
    if (selected.length < MIN_SELECTIONS) return;
    setPhase('submitting');
    setErrorMsg('');
    try {
      const res = await fetch(`${RENDER_SERVER}/generate-swms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: jobId, selected_hazard_ids: selected, staff_id: staffId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Generation failed');
      setSwmsUrl(data.swms_url);
      setPhase('done');
      if (onComplete) onComplete(data.swms_url);
    } catch (err) {
      setErrorMsg(err.message);
      setPhase('error');
    }
  };

  if (phase === 'idle') {
    return <button className="swms-fill-btn" onClick={() => setPhase('selecting')}>📋 Fill In SWMS</button>;
  }

  if (phase === 'selecting') {
    const remaining = Math.max(0, MIN_SELECTIONS - selected.length);
    const canSubmit = selected.length >= MIN_SELECTIONS;
    return (
      <div className="swms-fillin-panel">
        <div className="fillin-header">
          <h3>At work today I will be:</h3>
          <p className="fillin-hint">
            {canSubmit ? `✅ ${selected.length} tasks selected — ready to submit` : `Select at least ${remaining} more task${remaining !== 1 ? 's' : ''}`}
          </p>
        </div>
        <div className="task-list">
          {hazards.map(h => {
            const isSelected = selected.includes(h.id);
            return (
              <button key={h.id} className={`task-btn ${isSelected ? 'selected' : ''}`} onClick={() => toggleHazard(h.id)}>
                <span className="task-check">{isSelected ? '✓' : '+'}</span>
                <span className="task-label">{h.task}</span>
              </button>
            );
          })}
        </div>
        <div className="fillin-actions">
          <button className="cancel-btn" onClick={() => { setPhase('idle'); setSelected([]); }}>Cancel</button>
          <button className={`submit-btn ${canSubmit ? 'ready' : 'disabled'}`} onClick={handleSubmit} disabled={!canSubmit}>
            Submit SWMS ({selected.length}/{MIN_SELECTIONS}+)
          </button>
        </div>
      </div>
    );
  }

  if (phase === 'submitting') {
    return (
      <div className="swms-status">
        <div className="spinner" />
        <p>Building your SWMS document…</p>
        <p className="sub-text">This takes about 10 seconds</p>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="swms-status done">
        <div className="done-icon">✅</div>
        <p><strong>SWMS Generated!</strong></p>
        <p className="sub-text">Review the document below, then sign.</p>
        {swmsUrl && <a href={swmsUrl} target="_blank" rel="noopener noreferrer" className="view-doc-btn">📄 View SWMS PDF</a>}
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="swms-status error">
        <p>❌ Failed to generate SWMS</p>
        <p className="sub-text">{errorMsg}</p>
        <button className="retry-btn" onClick={() => setPhase('selecting')}>Try Again</button>
      </div>
    );
  }
}

const FALLBACK_HAZARDS = [
  { id: "h01", task: "Deploying traffic control signs & devices" },
  { id: "h02", task: "Stopping & releasing traffic with lollipop" },
  { id: "h03", task: "Working adjacent to live traffic" },
  { id: "h04", task: "Setting up taper with cones" },
  { id: "h05", task: "Communicating via radio" },
  { id: "h06", task: "Working night shifts" },
  { id: "h07", task: "Extended shift - fatigue management" },
  { id: "h08", task: "Working in extreme heat" },
  { id: "h09", task: "Managing pedestrian access" },
  { id: "h10", task: "Working near plant & machinery" },
  { id: "h11", task: "Emergency vehicle approach" },
  { id: "h12", task: "Managing distracted or aggressive drivers" },
  { id: "h13", task: "Wet weather operations" },
  { id: "h14", task: "Incorrect signage placement" },
  { id: "h15", task: "End-of-shift pack-up" }
];

export default SWMSFillIn;
