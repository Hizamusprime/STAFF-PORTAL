import React, { useRef } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import './SignaturePad.css';

function SignaturePad({ onSave, onCancel }) {
  const sigRef = useRef();

  const clear = () => {
    sigRef.current.clear();
  };

  const save = () => {
    if (sigRef.current.isEmpty()) {
      alert('Please sign before saving');
      return;
    }
    const signatureData = sigRef.current.toDataURL('image/png');
    onSave(signatureData);
  };

  return (
    <div className="signature-modal">
      <div className="signature-content">
        <h3>Sign Below</h3>
        <div className="signature-box">
          <SignatureCanvas
            ref={sigRef}
            canvasProps={{
              className: 'signature-canvas'
            }}
          />
        </div>
        <div className="signature-buttons">
          <button onClick={clear} className="btn-clear">Clear</button>
          <button onClick={onCancel} className="btn-cancel">Cancel</button>
          <button onClick={save} className="btn-save">Save Signature</button>
        </div>
      </div>
    </div>
  );
}

export default SignaturePad;