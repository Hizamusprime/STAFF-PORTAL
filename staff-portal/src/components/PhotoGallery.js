import React from 'react';
import './PhotoGallery.css';

function PhotoGallery({ photos }) {
  if (!photos || photos.length === 0) {
    return <p className="no-photos">No photos yet</p>;
  }

  return (
    <div className="photo-gallery">
      {photos.map((photo) => (
        <div key={photo.id} className="photo-item">
          <img src={photo.photo_url} alt={photo.caption || 'Job photo'} />
          {photo.caption && <p className="photo-caption">{photo.caption}</p>}
          <p className="photo-date">
            {new Date(photo.taken_at).toLocaleString()}
          </p>
        </div>
      ))}
    </div>
  );
}

export default PhotoGallery;