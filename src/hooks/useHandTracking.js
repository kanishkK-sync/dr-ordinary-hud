import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

export const useHandTracking = (externalVideoRef) => {
    const [result, setResult] = useState({ landmarks: [], handedness: [] });
    const [loading, setLoading] = useState(true);
    const handLandmarkerRef = useRef(null);
    const internalVideoRef = useRef(null);
    const requestRef = useRef(null);

    // Use external ref or internal fallback
    const videoRef = externalVideoRef || internalVideoRef;

    useEffect(() => {
        let active = true;

        const setupMediaPipe = async () => {
            try {
                const vision = await FilesetResolver.forVisionTasks(
                    "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
                );

                if (!active) return;

                handLandmarkerRef.current = await HandLandmarker.createFromOptions(vision, {
                    baseOptions: {
                        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
                        delegate: "GPU"
                    },
                    runningMode: "VIDEO",
                    numHands: 2,
                    minHandDetectionConfidence: 0.6, // Increased for stability
                    minHandPresenceConfidence: 0.6,
                    minTrackingConfidence: 0.6
                });

                if (active) {
                    console.log('Dr. Strange Model Loaded');
                }
            } catch (error) {
                console.error("Error setting up MediaPipe:", error);
                // Note: We don't stop loading here, we let the camera handle the UI state
                // so the user still sees the video feed even if model fails.
            }
        };

        const setupCamera = async () => {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({
                    video: {
                        facingMode: 'user',
                        width: { ideal: 1280 },
                        height: { ideal: 720 }
                    }
                });

                if (!active) return;

                if (!externalVideoRef) {
                    const video = document.createElement("video");
                    internalVideoRef.current = video;
                }

                const video = videoRef.current;
                if (video) {
                    video.srcObject = stream;
                    video.autoplay = true;
                    video.playsInline = true;
                    video.muted = true;

                    video.onloadeddata = () => {
                        if (active) {
                            // Critical Fix: Remove loading screen as soon as camera is ready
                            setLoading(false);
                            predictWebcam();
                        }
                    };
                }
            } catch (error) {
                console.error("Error accessing webcam:", error);
                setLoading(false);
            }
        };

        const predictWebcam = () => {
            const video = videoRef.current;
            // Only tracking if model is loaded AND video is ready
            if (handLandmarkerRef.current && video && video.readyState >= 2) {
                try {
                    const trackingResult = handLandmarkerRef.current.detectForVideo(video, performance.now());

                    if (trackingResult) {
                        setResult({
                            landmarks: trackingResult.landmarks,
                            handedness: trackingResult.handedness
                        });
                    }
                } catch (e) {
                    console.error("Prediction error:", e);
                }
            }
            requestRef.current = requestAnimationFrame(predictWebcam);
        };

        // Initialize both in parallel
        setupMediaPipe();
        setupCamera();

        return () => {
            active = false;
            if (requestRef.current) cancelAnimationFrame(requestRef.current);
            if (handLandmarkerRef.current) handLandmarkerRef.current.close();

            const video = videoRef.current;
            if (video && video.srcObject) {
                video.srcObject.getTracks().forEach(track => track.stop());
            }
        };
    }, [externalVideoRef]);

    return {
        landmarks: result.landmarks || [],
        handedness: result.handedness || [],
        loading
    };
};
