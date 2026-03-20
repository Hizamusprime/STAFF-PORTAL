import React, { useState, useRef } from 'react';
import { supabase } from '../supabaseClient';
import './PhotoUpload.css';

function PhotoUpload({ jobId, staffId, onUploadComplete }) {
  const [uploading, setUploading] = useState(false);
  const [caption, setCaption] = useState('');
  const [preview, setPreview] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef();

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreview(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      alert('Please select a photo first');
      return;
    }

    setUploading(true);

    try {
      // Get location if available
      let latitude = null;
      let longitude = null;
      
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 5000 });
          });
          latitude = position.coords.latitude;
          longitude = position.coords.longitude;
        } catch (e) {
          console.log('Location not available');
        }
      }

      // Upload to Supabase Storage
      const fileName = `${jobId}/${Date.now()}_${selectedFile.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('job-photos')
        .upload(fileName, selectedFile);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('job-photos')
        .getPublicUrl(fileName);

      // Save to database
      const { error: dbError } = await supabase
        .from('job_photos')
        .insert({
          job_id: jobId,
          staff_id: staffId,
          photo_url: urlData.publicUrl,
          caption: caption || null,
          latitude,
          longitude,
        });

      if (dbError) throw dbError;

      alert('Photo uploaded successfully!');
      setPreview(null);
      setSelectedFile(null);
      setCaption('');
      onUploadComplete();

    } catch (error) {
      console.error('Upload error:', error);
      alert('Failed to upload photo');
    } finally {
      setUploading(false);
    }
  };

  const handleCancel = () => {
    setPreview(null);
    setSelectedFile(null);
    setCaption('');
  };

  return (
    <div className="photo-upload">
      {!preview ? (
        <div className="upload-buttons">
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileSelect}
            ref={fileInputRef}
            style={{ display: 'none' }}
          />
          <button 
            onClick={() => fileInputRef.current.click()} 
            className="camera-btn"
          >
            📷 Take Photo
          </button>
          <button 
            onClick={() => {
              fileInputRef.current.removeAttribute('capture');
              fileInputRef.current.click();
            }} 
            className="gallery-btn"
          >
            🖼️ Choose from Gallery
          </button>
        </div>
      ) : (
        <div className="preview-container">
          <img src={preview} alt="Preview" className="photo-preview" />
          <input
            type="text"
            placeholder="Add a caption (optional)"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="caption-input"
          />
          <div className="preview-buttons">
            <button onClick={handleCancel} className="cancel-btn" disabled={uploading}>
              Cancel
            </button>
            <button onClick={handleUpload} className="upload-btn" disabled={uploading}>
              {uploading ? 'Uploading...' : '✓ Upload Photo'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default PhotoUpload;