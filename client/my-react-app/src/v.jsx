import React, { useState, useEffect, useRef } from 'react';

const CameraComponent = () => {
  const [error, setError] = useState(null);
  const [stream, setStream] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const videoRef = useRef(null);
  const isMounted = useRef(true); // Track component mount state

  useEffect(() => {
    isMounted.current = true;

    async function startCamera() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error('Browser does not support camera access');
        }

        const mediaStream = await navigator.mediaDevices.getUserMedia({ 
          video: true,
          audio: false
        });

        if (!isMounted.current) return; // Skip if component unmounted

        setStream(mediaStream);

        if (videoRef.current) {
          videoRef.current.srcObject = mediaStream;
          
          // Wait for metadata to load before playing
          videoRef.current.onloadedmetadata = () => {
            if (!isMounted.current) return;
            videoRef.current.play()
              .then(() => setIsPlaying(true))
              .catch((err) => {
                console.error("Autoplay blocked:", err);
                setError("Click the video to start.");
              });
          };
        }
      } catch (err) {
        if (!isMounted.current) return;
        setError(err.message || 'Camera access failed.');
      }
    }

    startCamera();

    return () => {
      isMounted.current = false; // Mark component as unmounted
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleVideoClick = () => {
    if (videoRef.current && !isPlaying) {
      videoRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => setError("Failed to start video."));
    }
  };

  return (
    <div style={{ width: '100%', height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
      {error ? (
        <div style={{ color: 'red', textAlign: 'center' }}>
          {error}
          <button onClick={() => window.location.reload()}>Retry</button>
        </div>
      ) : (
        <video 
          ref={videoRef}
          onClick={handleVideoClick}
          style={{ width: '100%', height: 'auto', backgroundColor: 'black', cursor: 'pointer' }}
          playsInline
          muted
        />
      )}
    </div>
  );
};

export default CameraComponent;