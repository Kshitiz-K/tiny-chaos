import { useCallback, useEffect, useRef, useState } from 'react';
import { FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';
import { Camera, CameraOff, Eye, EyeOff, RotateCcw, Sparkles, Zap } from 'lucide-react';
import { playBubblePop } from '../../lib/audio';

type PaletteKey = 'neon' | 'pastel' | 'disco';
type CameraStartupStep = 'camera' | 'detector';

const PALETTES: Record<PaletteKey, string[]> = {
  neon: ['#ec4899', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#3b82f6'],
  pastel: ['#f9a8d4', '#c4b5fd', '#67e8f9', '#6ee7b7', '#fde047', '#fdba74', '#93c5fd'],
  disco: ['#111827', '#7c3aed', '#db2777', '#059669', '#ea580c', '#0284c7', '#be123c'],
};

let visionResolverPromise: ReturnType<typeof FilesetResolver.forVisionTasks> | null = null;

function getVisionResolver() {
  if (!visionResolverPromise) {
    visionResolverPromise = FilesetResolver.forVisionTasks('/mediapipe/wasm').catch((error) => {
      visionResolverPromise = null;
      throw error;
    });
  }
  return visionResolverPromise;
}

function getCameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      return 'Camera access was denied by your browser or system. Allow camera access for this page in site settings, then retry.';
    }
    if (error.name === 'NotFoundError') {
      return 'No camera was found. Connect a camera, then retry.';
    }
    if (error.name === 'NotReadableError') {
      return 'The camera is busy or could not start. Close other apps using it, then retry.';
    }
    if (error.name === 'AbortError') {
      return 'The camera connection was interrupted. Try connecting again.';
    }
    if (error.name === 'OverconstrainedError') {
      return 'This camera could not start with the available settings. Try connecting again.';
    }
  }
  return error instanceof Error
    ? error.message
    : 'Could not connect to the camera or start face tracking. Try again.';
}

function lowerQuartile(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * 0.25)] ?? 0;
}

export default function BlinkColorChanger() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<FaceLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const smoothedScoresRef = useRef({ left: 0, right: 0 });
  const calibrationSamplesRef = useRef<{ left: number[]; right: number[] }>({ left: [], right: [] });
  const calibrationStartedAtRef = useRef<number | null>(null);
  const calibratedOpenRef = useRef<{ left: number; right: number } | null>(null);
  const blinkPhaseRef = useRef<'open' | 'closing' | 'closed' | 'reopening'>('open');
  const blinkClosedAtRef = useRef(0);
  const blinkReopenedAtRef = useRef(0);
  const lastBlinkAtRef = useRef(0);
  const lastEyeScoresUpdateRef = useRef(0);
  const thresholdRef = useRef(0.68);
  const paletteRef = useRef<PaletteKey>('neon');
  const cameraAttemptRef = useRef(0);
  const cameraStartInFlightRef = useRef(false);

  const [status, setStatus] = useState<'idle' | 'loading' | 'active' | 'error'>('idle');
  const [loadingStep, setLoadingStep] = useState<CameraStartupStep>('camera');
  const [errorMsg, setErrorMsg] = useState('');
  const [palette, setPalette] = useState<PaletteKey>('neon');
  const [bgColor, setBgColor] = useState('#8b5cf6');
  const [blinkCount, setBlinkCount] = useState(0);
  const [threshold, setThreshold] = useState(0.68);
  const [hidePreview, setHidePreview] = useState(false);
  const [eyeScores, setEyeScores] = useState({ left: 0, right: 0 });
  const [flashPulse, setFlashPulse] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [calibrationHasFace, setCalibrationHasFace] = useState(false);
  const [calibrationComplete, setCalibrationComplete] = useState(false);

  useEffect(() => {
    thresholdRef.current = threshold;
  }, [threshold]);

  useEffect(() => {
    paletteRef.current = palette;
  }, [palette]);

  const cycleColor = useCallback(() => {
    const colors = PALETTES[paletteRef.current];
    setBgColor((prev) => {
      const others = colors.filter((c) => c !== prev);
      return others[Math.floor(Math.random() * others.length)] ?? colors[0];
    });
    setBlinkCount((c) => c + 1);
    setFlashPulse(true);
    playBubblePop(1.15);
    window.setTimeout(() => setFlashPulse(false), 180);
  }, []);

  const stopCameraAndModel = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (landmarkerRef.current) {
      landmarkerRef.current.close();
      landmarkerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      cameraAttemptRef.current += 1;
      stopCameraAndModel();
    };
  }, [stopCameraAndModel]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest('button, input, textarea, select, [role="slider"], [contenteditable="true"]')
      ) {
        return;
      }
      e.preventDefault();
      cycleColor();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cycleColor]);

  const beginCalibration = useCallback(() => {
    calibrationSamplesRef.current = { left: [], right: [] };
    calibrationStartedAtRef.current = null;
    calibratedOpenRef.current = null;
    smoothedScoresRef.current = { left: 0, right: 0 };
    blinkPhaseRef.current = 'open';
    blinkClosedAtRef.current = 0;
    blinkReopenedAtRef.current = 0;
    setCalibrationHasFace(false);
    setCalibrationComplete(false);
    setIsCalibrating(true);
  }, []);

  const startDetectionLoop = useCallback(() => {
    let lastVideoTime = -1;

    const tick = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2 && video.currentTime !== lastVideoTime) {
        lastVideoTime = video.currentTime;
        const now = performance.now();
        const result = landmarker.detectForVideo(video, now);
        const categories = result.faceBlendshapes?.[0]?.categories;

        if (categories) {
          const leftScore = categories.find((c) => c.categoryName === 'eyeBlinkLeft')?.score ?? 0;
          const rightScore = categories.find((c) => c.categoryName === 'eyeBlinkRight')?.score ?? 0;
          const smoothing = 0.48;
          const previous = smoothedScoresRef.current;
          const smoothed = {
            left: previous.left + (leftScore - previous.left) * smoothing,
            right: previous.right + (rightScore - previous.right) * smoothing,
          };
          smoothedScoresRef.current = smoothed;

          if (now - lastEyeScoresUpdateRef.current >= 120) {
            lastEyeScoresUpdateRef.current = now;
            setEyeScores(smoothed);
          }

          if (!calibratedOpenRef.current) {
            if (calibrationStartedAtRef.current === null) {
              calibrationStartedAtRef.current = now;
              calibrationSamplesRef.current = { left: [], right: [] };
            }
            setCalibrationHasFace(true);
            calibrationSamplesRef.current.left.push(smoothed.left);
            calibrationSamplesRef.current.right.push(smoothed.right);

            if (
              now - calibrationStartedAtRef.current >= 2000 &&
              calibrationSamplesRef.current.left.length >= 20
            ) {
              calibratedOpenRef.current = {
                left: lowerQuartile(calibrationSamplesRef.current.left),
                right: lowerQuartile(calibrationSamplesRef.current.right),
              };
              calibrationSamplesRef.current = { left: [], right: [] };
              blinkPhaseRef.current = 'open';
              setCalibrationComplete(true);
              setIsCalibrating(false);
            }
          } else {
            const baseline = calibratedOpenRef.current;
            const highLeft = Math.max(thresholdRef.current, baseline.left + 0.14);
            const highRight = Math.max(thresholdRef.current, baseline.right + 0.14);
            const lowLeft = Math.max(baseline.left + 0.08, highLeft * 0.48);
            const lowRight = Math.max(baseline.right + 0.08, highRight * 0.48);
            const bothClosed = smoothed.left >= highLeft && smoothed.right >= highRight;
            const bothOpen = smoothed.left <= lowLeft && smoothed.right <= lowRight;

            switch (blinkPhaseRef.current) {
              case 'open':
                if (bothClosed) {
                  blinkPhaseRef.current = 'closing';
                  blinkClosedAtRef.current = now;
                }
                break;
              case 'closing':
                if (!bothClosed) {
                  blinkPhaseRef.current = 'open';
                } else if (now - blinkClosedAtRef.current >= 70) {
                  blinkPhaseRef.current = 'closed';
                }
                break;
              case 'closed':
                if (bothOpen) {
                  blinkPhaseRef.current = 'reopening';
                  blinkReopenedAtRef.current = now;
                }
                break;
              case 'reopening':
                if (!bothOpen) {
                  blinkPhaseRef.current = 'closed';
                } else if (now - blinkReopenedAtRef.current >= 100) {
                  const closedFor = now - blinkClosedAtRef.current;
                  if (closedFor <= 700 && now - lastBlinkAtRef.current >= 550) {
                    lastBlinkAtRef.current = now;
                    cycleColor();
                  }
                  blinkPhaseRef.current = 'open';
                  blinkClosedAtRef.current = 0;
                  blinkReopenedAtRef.current = 0;
                }
                break;
            }
          }
        } else {
          if (!calibratedOpenRef.current) {
            calibrationStartedAtRef.current = null;
            calibrationSamplesRef.current = { left: [], right: [] };
            setCalibrationHasFace(false);
          }
          smoothedScoresRef.current = { left: 0, right: 0 };
          blinkPhaseRef.current = 'open';
          blinkClosedAtRef.current = 0;
          blinkReopenedAtRef.current = 0;
          if (now - lastEyeScoresUpdateRef.current >= 120) {
            lastEyeScoresUpdateRef.current = now;
            setEyeScores({ left: 0, right: 0 });
          }
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [cycleColor]);

  const handleEnableCamera = useCallback(async () => {
    if (cameraStartInFlightRef.current) return;

    cameraStartInFlightRef.current = true;
    const attemptId = ++cameraAttemptRef.current;
    setStatus('loading');
    setLoadingStep('camera');
    setErrorMsg('');
    stopCameraAndModel();

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera access needs localhost or a secure HTTPS page.');
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'user' },
            width: { ideal: 640 },
            height: { ideal: 480 },
          },
          audio: false,
        });
      } catch (error) {
        if (!(error instanceof DOMException) || error.name !== 'OverconstrainedError') {
          throw error;
        }
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }

      if (attemptId !== cameraAttemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      const video = videoRef.current;
      streamRef.current = stream;
      if (!video) {
        throw new Error('The camera preview is not ready. Close and reopen the program.');
      }
      video.srcObject = stream;

      setLoadingStep('detector');
      const visionPromise = getVisionResolver();
      await Promise.all([video.play(), visionPromise]);
      const vision = await visionPromise;

      if (attemptId !== cameraAttemptRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (video.srcObject === stream) video.srcObject = null;
        return;
      }

      let landmarker: FaceLandmarker;
      try {
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/face_landmarker.task',
            delegate: 'GPU',
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      } catch {
        landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: '/mediapipe/face_landmarker.task',
            delegate: 'CPU',
          },
          outputFaceBlendshapes: true,
          runningMode: 'VIDEO',
          numFaces: 1,
        });
      }

      if (attemptId !== cameraAttemptRef.current) {
        landmarker.close();
        stream.getTracks().forEach((track) => track.stop());
        if (streamRef.current === stream) streamRef.current = null;
        if (video.srcObject === stream) video.srcObject = null;
        return;
      }

      landmarkerRef.current = landmarker;
      beginCalibration();
      setStatus('active');
      startDetectionLoop();
    } catch (error) {
      if (attemptId === cameraAttemptRef.current) {
        stopCameraAndModel();
        setStatus('error');
        setErrorMsg(getCameraErrorMessage(error));
      }
    } finally {
      if (attemptId === cameraAttemptRef.current) {
        cameraStartInFlightRef.current = false;
      }
    }
  }, [beginCalibration, startDetectionLoop, stopCameraAndModel]);

  return (
    <div
      className="relative flex h-full min-h-[480px] flex-col items-center justify-between overflow-hidden p-5 text-white transition-colors duration-300"
      style={{ backgroundColor: bgColor }}
    >
      {/* Subtle flash aura on blink */}
      <div
        className={`pointer-events-none absolute inset-0 bg-white transition-opacity duration-200 ${
          flashPulse ? 'opacity-25' : 'opacity-0'
        }`}
      />

      {/* Top HUD */}
      <div className="relative z-10 flex w-full max-w-3xl flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-950/45 px-4 py-3 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <Eye className="h-5 w-5 text-pink-300" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/70">
              Blinks Detected
            </p>
            <div className="mt-1 flex items-center gap-2">
              <p className="font-display text-2xl font-bold leading-none">{blinkCount}</p>
              <button
                type="button"
                title="Reset blink count"
                aria-label="Reset blink count"
                onClick={() => setBlinkCount(0)}
                className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg bg-white/15 text-white/85 transition hover:bg-white/25"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(['neon', 'pastel', 'disco'] as PaletteKey[]).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPalette(key)}
              className={`cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold capitalize transition ${
                palette === key
                  ? 'bg-white text-slate-900 shadow'
                  : 'bg-white/15 text-white hover:bg-white/25'
              }`}
            >
              {key}
            </button>
          ))}
        </div>
      </div>

      {/* Center Stage */}
      <div className="relative z-10 my-4 flex flex-col items-center justify-center gap-5 text-center">
        {status === 'idle' && (
          <div className="max-w-md rounded-3xl bg-slate-950/60 p-6 shadow-xl backdrop-blur-md">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-pink-500 text-white shadow-lg">
              <Camera className="h-7 w-7" />
            </div>
            <h3 className="font-display mt-4 text-2xl font-bold">
              Allow Camera to Blink-Shift Colors
            </h3>
            <p className="mt-2 text-sm text-white/80">
              Uses MediaPipe Face Landmarker right inside your browser. Video never leaves your
              device.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleEnableCamera()}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white px-5 py-3 text-sm font-extrabold text-slate-900 shadow-lg transition hover:scale-105"
              >
                <Camera className="h-4 w-4 text-pink-500" />
                Enable Camera
              </button>
              <button
                type="button"
                onClick={cycleColor}
                className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-white/15 px-4 py-3 text-sm font-extrabold text-white transition hover:bg-white/25"
              >
                <Zap className="h-4 w-4 text-amber-300" />
                Test Blink (Space)
              </button>
            </div>
          </div>
        )}

        {status === 'loading' && (
          <div className="rounded-3xl bg-slate-950/60 px-8 py-6 backdrop-blur-md">
            {loadingStep === 'camera' ? (
              <Camera className="mx-auto h-8 w-8 animate-pulse text-amber-300" />
            ) : (
              <Sparkles className="mx-auto h-8 w-8 animate-spin text-amber-300" />
            )}
            <p className="font-display mt-3 text-lg font-bold">
              {loadingStep === 'camera' ? 'Connecting to camera...' : 'Starting face detector...'}
            </p>
            <p className="mt-1 text-xs text-white/65">
              {loadingStep === 'camera'
                ? 'Allow the browser permission prompt if it appears.'
                : 'Camera connected. Finishing blink tracking setup.'}
            </p>
          </div>
        )}

        {status === 'error' && (
          <div className="max-w-md rounded-3xl bg-slate-950/70 p-6 backdrop-blur-md">
            <CameraOff className="mx-auto h-9 w-9 text-rose-400" />
            <h3 className="font-display mt-3 text-xl font-bold">Camera Not Available</h3>
            <p className="mt-1.5 text-sm text-white/80">{errorMsg}</p>
            {(errorMsg.toLowerCase().includes('denied') ||
              errorMsg.toLowerCase().includes('permission')) && (
              <p className="mt-2 text-xs text-white/65">
                Allow camera access for this page in your browser or system settings, then retry.
              </p>
            )}
            <div className="mt-4 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleEnableCamera()}
                className="cursor-pointer rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-slate-900"
              >
                Retry Camera
              </button>
              <button
                type="button"
                onClick={cycleColor}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-300 px-4 py-2 text-xs font-extrabold text-slate-900"
              >
                <Zap className="h-3.5 w-3.5" />
                Simulate Blink (Space)
              </button>
            </div>
          </div>
        )}

        {/* Video Element kept mounted cleanly while active/loading */}
        <div
          className={`relative overflow-hidden rounded-3xl border-4 border-white/60 bg-slate-950/40 shadow-2xl transition-all ${
            status === 'active' ? 'block' : 'hidden'
          }`}
        >
          <video
            ref={videoRef}
            playsInline
            muted
            className={`h-48 w-64 scale-x-[-1] object-cover sm:h-56 sm:w-72 ${
              hidePreview ? 'blur-xl opacity-30' : ''
            }`}
          />
          <button
            type="button"
            onClick={() => setHidePreview((v) => !v)}
            className="absolute right-2.5 bottom-2.5 inline-flex cursor-pointer items-center gap-1 rounded-full bg-slate-950/70 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm hover:bg-slate-950"
          >
            {hidePreview ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {hidePreview ? 'Show Cam' : 'Blur Cam'}
          </button>
        </div>

        {status === 'active' && (
          <p className="max-w-md rounded-xl bg-slate-950/45 px-4 py-2 text-xs font-semibold text-white/85 backdrop-blur-md">
            {calibrationComplete
              ? 'Tracking is ready. Blink naturally; a full close and reopen counts once.'
              : isCalibrating && calibrationHasFace
                ? 'Keep your face centered and eyes open while tracking calibrates.'
                : 'Center your face in the camera to begin a short eye-open calibration.'}
          </p>
        )}

        {status === 'active' && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <div className="rounded-2xl bg-slate-950/45 px-4 py-2 backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase text-white/75">Left Eye Blink</p>
              <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full bg-amber-300 transition-all duration-75"
                  style={{ width: `${Math.round(eyeScores.left * 100)}%` }}
                />
              </div>
            </div>
            <div className="rounded-2xl bg-slate-950/45 px-4 py-2 backdrop-blur-md">
              <p className="text-[11px] font-bold uppercase text-white/75">Right Eye Blink</p>
              <div className="mt-1 h-2 w-28 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full bg-pink-300 transition-all duration-75"
                  style={{ width: `${Math.round(eyeScores.right * 100)}%` }}
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="relative z-10 flex w-full max-w-3xl flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-950/45 px-4 py-3 backdrop-blur-md">
        <label className="flex flex-1 items-center gap-3 text-xs font-bold">
          <span className="shrink-0">Blink Threshold</span>
          <input
            type="range"
            min="0.5"
            max="0.88"
            step="0.01"
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="w-full accent-amber-300"
          />
          <span className="w-10 text-right">{Math.round(threshold * 100)}%</span>
        </label>

        <div className="flex items-center gap-2">
          {status === 'active' && (
            <button
              type="button"
              onClick={beginCalibration}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-white/15 px-3 py-1.5 text-xs font-extrabold text-white transition hover:bg-white/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Recalibrate
            </button>
          )}
          <span className="rounded-xl bg-white/15 px-3 py-1.5 font-mono text-xs font-bold">
            {bgColor.toUpperCase()}
          </span>
          <button
            type="button"
            onClick={cycleColor}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-amber-300 px-3.5 py-1.5 text-xs font-extrabold text-slate-900 transition hover:bg-amber-200"
          >
            <Zap className="h-3.5 w-3.5" />
            Manual Blink
          </button>
        </div>
      </div>
    </div>
  );
}
