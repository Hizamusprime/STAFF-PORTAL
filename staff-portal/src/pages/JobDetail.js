import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { supabase } from '../supabaseClient';
import SignaturePad from '../components/SignaturePad';
import PhotoUpload from '../components/PhotoUpload';
import PhotoGallery from '../components/PhotoGallery';
import SWMSFillIn from '../components/SWMSFillIn';
import './JobDetail.css';

function JobDetail({ session }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('details');
  const [showSignature, setShowSignature] = useState(false);
  const [signingType, setSigningType] = useState(null);
  const [signatures, setSignatures] = useState({ swms: null, toolbox: null });
  const [photos, setPhotos] = useState([]);

  useEffect(() => {
    fetchJob();
    fetchSignatures();
    fetchPhotos();
  }, [id]);

  const fetchJob = async () => {
    const { data, error } = await supabase
      .from('jobs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching job:', error);
    } else {
      setJob(data);
    }
    setLoading(false);
  };

  const fetchSignatures = async () => {
    const { data, error } = await supabase
      .from('signatures')
      .select('*')
      .eq('job_id', id);

    if (data) {
      const sigs = { swms: null, toolbox: null };
      data.forEach(sig => {
        sigs[sig.document_type] = sig;
      });
      setSignatures(sigs);
    }
  };

  const fetchPhotos = async () => {
    const { data, error } = await supabase
      .from('job_photos')
      .select('*')
      .eq('job_id', id)
      .order('taken_at', { ascending: false });

    if (data) {
      setPhotos(data);
    }
  };

  const handleSign = (type) => {
    setSigningType(type);
    setShowSignature(true);
  };

  const saveSignature = async (signatureData) => {
    const fileName = `${id}_${signingType}_${Date.now()}.png`;
    const base64Data = signatureData.replace(/^data:image\/png;base64,/, '');
    
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('signatures')
      .upload(fileName, decode(base64Data), {
        contentType: 'image/png'
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      alert('Failed to upload signature');
      return;
    }

    const { data: urlData } = supabase.storage
      .from('signatures')
      .getPublicUrl(fileName);

    const { error: dbError } = await supabase
      .from('signatures')
      .insert({
        job_id: id,
        staff_id: session.user.id,
        document_type: signingType,
        signature_url: urlData.publicUrl,
      });

    if (dbError) {
      console.error('Database error:', dbError);
      alert('Failed to save signature');
      return;
    }

    if (signingType === 'swms') {
      await fetch('https://stc-swms-server.onrender.com/regenerate-swms-signatures', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ job_id: id })
      });
      fetchJob();
    }
    setShowSignature(false);
    fetchSignatures();
    alert(`${signingType.toUpperCase()} signed successfully!`);
  };

  if (loading) {
    return <div className="loading">Loading job...</div>;
  }

  if (!job) {
    return <div className="loading">Job not found</div>;
  }

  return (
    <div className="job-detail">
      <header className="job-header">
        <button onClick={() => navigate('/')} className="back-btn">← Back</button>
        <h1>{job.job_id || 'Job Details'}</h1>
      </header>

      <div className="tabs">
        <button 
          className={activeTab === 'details' ? 'active' : ''} 
          onClick={() => setActiveTab('details')}
        >
          Details
        </button>
        <button 
          className={activeTab === 'swms' ? 'active' : ''} 
          onClick={() => setActiveTab('swms')}
        >
          SWMS {signatures.swms && '✓'}
        </button>
        <button 
          className={activeTab === 'toolbox' ? 'active' : ''} 
          onClick={() => setActiveTab('toolbox')}
        >
          Toolbox {signatures.toolbox && '✓'}
        </button>
        <button 
          className={activeTab === 'photos' ? 'active' : ''} 
          onClick={() => setActiveTab('photos')}
        >
          Photos {photos.length > 0 && `(${photos.length})`}
        </button>
      </div>

      <div className="tab-content">
        {activeTab === 'details' && (
          <div className="details-tab">
            <div className="detail-card">
              <h3>📍 Location</h3>
              <p>{job.location || 'No location set'}</p>
            </div>
            <div className="detail-card">
              <h3>👤 Client</h3>
              <p>{job.client_name}</p>
              <p className="sub">{job.client_email}</p>
            </div>
            <div className="detail-card">
              <h3>📅 Schedule</h3>
              <p>{job.start_date}</p>
              <p className="sub">{job.start_time} - {job.finish_time}</p>
            </div>
            <div className="detail-card">
              <h3>👷 Crew</h3>
              <p>{job.crew_size} staff</p>
              <p className="sub">{job.vehicles} vehicle(s)</p>
            </div>
            {job.notes && (
              <div className="detail-card">
                <h3>📝 Notes</h3>
                <p>{job.notes}</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'swms' && (
          <div className="document-tab">
            <h2>Safe Work Method Statement</h2>
            {!job.swms_url && (
              <SWMSFillIn
                jobId={id}
                staffId={session.user.id}
                onComplete={(url) => setJob(prev => ({ ...prev, swms_url: url }))}
              />
            )}
            {job.swms_url && (
              <a href={job.swms_url} target="_blank" rel="noopener noreferrer" className="view-doc-btn">
                📄 Review SWMS Document
              </a>
            )}
            {signatures.swms ? (
              <div className="signed-info">
                <p>✅ Signed on {new Date(signatures.swms.signed_at).toLocaleString()}</p>
                <img src={signatures.swms.signature_url} alt="Signature" className="signature-preview" />
              </div>
            ) : (
              job.swms_url && (
                <button onClick={() => handleSign('swms')} className="sign-btn">
                  ✍️ Sign SWMS
                </button>
              )
            )}
          </div>
        )}

        {activeTab === 'toolbox' && (
          <div className="document-tab">
            <h2>Toolbox Talk</h2>
            {signatures.toolbox ? (
              <div className="signed-info">
                <p>✅ Signed on {new Date(signatures.toolbox.signed_at).toLocaleString()}</p>
                <img src={signatures.toolbox.signature_url} alt="Signature" className="signature-preview" />
              </div>
            ) : (
              <>
                <p>Please review the Toolbox Talk and sign below to confirm your attendance.</p>
                {job.toolbox_pdf_url && (
                  <a href={job.toolbox_pdf_url} target="_blank" rel="noopener noreferrer" className="view-doc-btn">
                    📄 View Toolbox Talk
                  </a>
                )}
                <button onClick={() => handleSign('toolbox')} className="sign-btn">
                  ✍️ Sign Toolbox Talk
                </button>
              </>
            )}
          </div>
        )}

        {activeTab === 'photos' && (
          <div className="photos-tab">
            <h2>📷 Site Photos</h2>
            <PhotoUpload 
              jobId={id} 
              staffId={session.user.id} 
              onUploadComplete={fetchPhotos} 
            />
            <PhotoGallery photos={photos} />
          </div>
        )}
      </div>

      {showSignature && (
        <SignaturePad
          onSave={saveSignature}
          onCancel={() => setShowSignature(false)}
        />
      )}
    </div>
  );
}

function decode(base64) {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export default JobDetail;