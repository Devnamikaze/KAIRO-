import { useRef, useState } from "react";
import { Camera, RotateCcw, Upload, X } from "lucide-react";

const DEFAULT_HOLOGRAM_SRC = "/src/assets/images/kairo_hologram_bust_1798773000877.jpg";

export type AssistantPhase = "Ready" | "Listening" | "Thinking" | "Speaking" | "Transcribing";

interface HologramCoreProps {
  photoDataUrl: string | null;
  intensity: number;
  phase: AssistantPhase;
  audioLevel: number;
  userName: string;
  onPhotoChange: (dataUrl: string | null) => void;
  onIntensityChange: (value: number) => void;
}

function resizeImageToDataUrl(source: HTMLImageElement | HTMLVideoElement, size = 560): string {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";

  const srcW = source instanceof HTMLVideoElement ? source.videoWidth : source.naturalWidth;
  const srcH = source instanceof HTMLVideoElement ? source.videoHeight : source.naturalHeight;
  const minDim = Math.min(srcW, srcH);
  const sx = (srcW - minDim) / 2;
  const sy = (srcH - minDim) / 2;

  ctx.fillStyle = "#040A18";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(source, sx, sy, minDim, minDim, 0, 0, size, size);
  return canvas.toDataURL("image/jpeg", 0.84);
}

export function HologramCore({
  photoDataUrl,
  intensity,
  phase,
  audioLevel,
  userName,
  onPhotoChange,
  onIntensityChange,
}: HologramCoreProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [imgFailed, setImgFailed] = useState(false);

  const isCustom = Boolean(photoDataUrl);
  const activeSrc = photoDataUrl || DEFAULT_HOLOGRAM_SRC;
  const scaleBoost = 1 + audioLevel * (phase === "Speaking" || phase === "Listening" ? 0.08 : 0.02);
  const glowOpacity = Math.min(
    0.92,
    (intensity / 100) * (phase === "Speaking" ? 0.72 + audioLevel * 0.25 : phase === "Listening" ? 0.65 + audioLevel * 0.25 : phase === "Thinking" ? 0.62 : 0.42)
  );

  const handleFileUpload = (ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const resized = resizeImageToDataUrl(img, 560);
        if (resized) {
          setImgFailed(false);
          onPhotoChange(resized);
        }
      };
      img.src = String(reader.result || "");
    };
    reader.readAsDataURL(file);
    ev.target.value = "";
  };

  const closeCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraOpen(false);
    setCameraError(null);
  };

  const openCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera capture is unavailable in this browser.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 640 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => undefined);
        }
      }, 60);
    } catch {
      setCameraError("Camera access was denied. You can upload a photo instead.");
    }
  };

  const captureSnapshot = () => {
    if (!videoRef.current || !videoRef.current.videoWidth) return;
    const dataUrl = resizeImageToDataUrl(videoRef.current, 560);
    if (dataUrl) {
      setImgFailed(false);
      onPhotoChange(dataUrl);
    }
    closeCamera();
  };

  const statusTone =
    phase === "Listening"
      ? "text-sky-300"
      : phase === "Speaking"
        ? "text-cyan-200"
        : phase === "Thinking" || phase === "Transcribing"
          ? "text-amber-300"
          : "text-slate-400";

  return (
    <div className="flex flex-col items-center">
      {/* Projection stage */}
      <div className="relative flex items-center justify-center w-[280px] h-[280px] sm:w-[330px] sm:h-[330px]">
        {/* Ambient radial core aura */}
        <div
          className="absolute inset-0 rounded-full pointer-events-none transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${scaleBoost})`,
            background:
              "radial-gradient(circle, rgba(56,189,248,0.24) 0%, rgba(14,165,233,0.08) 48%, rgba(3,8,20,0) 72%)",
            opacity: glowOpacity,
          }}
        />

        {/* Outer rotating calibration rings */}
        <svg
          viewBox="0 0 360 360"
          className="absolute inset-0 w-full h-full pointer-events-none animate-holo-spin"
          aria-hidden="true"
        >
          <circle
            cx="180"
            cy="180"
            r="168"
            fill="none"
            stroke="rgba(56,189,248,0.20)"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
          <path
            d="M 180 12 A 168 168 0 0 1 324 94"
            fill="none"
            stroke="rgba(56,189,248,0.68)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 180 348 A 168 168 0 0 1 38 264"
            fill="none"
            stroke="rgba(14,165,233,0.5)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>

        <svg
          viewBox="0 0 360 360"
          className="absolute inset-4 w-[calc(100%-2rem)] h-[calc(100%-2rem)] pointer-events-none animate-holo-spin-reverse"
          aria-hidden="true"
        >
          <circle
            cx="180"
            cy="180"
            r="146"
            fill="none"
            stroke="rgba(56,189,248,0.16)"
            strokeWidth="1"
            strokeDasharray="2 7"
          />
          <path
            d="M 74 78 A 146 146 0 0 1 200 35"
            fill="none"
            stroke="rgba(125,211,252,0.55)"
            strokeWidth="1.75"
          />
        </svg>

        {/* Audio-reactive inner pulse ring */}
        <div
          className="absolute w-[214px] h-[214px] sm:w-[250px] sm:h-[250px] rounded-full border border-sky-400/35 pointer-events-none transition-transform duration-100 ease-out"
          style={{
            transform: `scale(${1 + audioLevel * 0.14})`,
            opacity: 0.35 + audioLevel * 0.65,
          }}
        />

        {/* Circular Holographic Portrait Aperture */}
        <div className="relative w-[204px] h-[204px] sm:w-[240px] sm:h-[240px] rounded-full overflow-hidden border border-sky-400/45 bg-[#040A18] shadow-[0_0_48px_rgba(14,165,233,0.22)]">
          {!imgFailed ? (
            <img
              src={activeSrc}
              alt={isCustom ? `Holographic portrait of ${userName}` : "KAiro holographic projection bust"}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover select-none transition-opacity duration-200"
              style={
                isCustom
                  ? {
                      filter: `grayscale(1) contrast(1.26) brightness(${0.92 + (intensity / 100) * 0.25})`,
                      opacity: 0.88,
                    }
                  : {
                      filter: `brightness(${0.94 + (intensity / 100) * 0.22}) contrast(1.08)`,
                    }
              }
            />
          ) : (
            <div className="flex flex-col items-center justify-center w-full h-full bg-gradient-to-b from-sky-950/60 to-[#040A18] text-sky-300/80">
              <span className="font-[var(--font-display)] text-3xl font-semibold tracking-wider">
                {userName.slice(0, 2).toUpperCase()}
              </span>
              <span className="mt-1 text-xs text-slate-400">Hologram Core</span>
            </div>
          )}

          {/* Electric-blue holographic duotone tint for uploaded user photos */}
          {isCustom && (
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(180deg, rgba(56,189,248,0.48) 0%, rgba(14,165,233,0.34) 55%, rgba(2,132,199,0.56) 100%)",
                mixBlendMode: "color",
                opacity: Math.max(0.45, intensity / 100),
              }}
            />
          )}

          {/* Scanlines overlay */}
          <div
            className="absolute inset-0 holo-scanlines pointer-events-none"
            style={{ opacity: isCustom ? (intensity / 100) * 0.62 : (intensity / 100) * 0.28 }}
          />

          {/* Slow optical sweep beam */}
          <div
            className="absolute inset-x-0 h-16 pointer-events-none animate-holo-sweep"
            style={{
              background:
                "linear-gradient(to bottom, rgba(56,189,248,0), rgba(125,211,252,0.22), rgba(56,189,248,0))",
            }}
          />

          {/* Subtle radial edge scrim */}
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                "radial-gradient(circle at 50% 45%, transparent 52%, rgba(3,8,20,0.72) 100%)",
            }}
          />
        </div>
      </div>

      {/* Projector pedestal glow */}
      <div
        className="w-48 h-2 -mt-2 rounded-full pointer-events-none"
        style={{
          background:
            "radial-gradient(ellipse at center, rgba(56,189,248,0.42) 0%, rgba(14,165,233,0.08) 55%, transparent 78%)",
          opacity: glowOpacity,
        }}
      />

      {/* Quiet state readout (text-first, no decorative dot) */}
      <div className="mt-4 flex flex-col items-center gap-1">
        <p className="font-[var(--font-display)] text-lg font-semibold tracking-wide text-slate-100">
          {userName}
        </p>
        <p className={`text-xs font-mono tabular-nums tracking-wide ${statusTone}`}>
          {phase}
          <span className="mx-2 text-slate-600">·</span>
          <span className="text-slate-400">{isCustom ? "Personal hologram" : "Default bust"}</span>
        </p>
      </div>

      {/* Audio bar equalizer */}
      <div
        className="mt-3 flex items-end justify-center gap-1 h-5"
        aria-hidden="true"
      >
        {[0.45, 0.72, 1, 0.85, 0.62, 0.94, 0.75, 0.5, 0.88, 0.66, 0.42].map((w, idx) => {
          const active = phase === "Speaking" || phase === "Listening";
          const h = active ? Math.max(4, Math.min(20, Math.round((0.18 + audioLevel * w) * 20))) : 3;
          return (
            <span
              key={idx}
              className="w-1 rounded-full bg-sky-400 transition-all duration-100 ease-out"
              style={{
                height: `${h}px`,
                opacity: active ? 0.55 + audioLevel * 0.45 : 0.24,
              }}
            />
          );
        })}
      </div>

      {/* Personalize hologram controls */}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileUpload}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-sky-200 bg-sky-500/10 hover:bg-sky-500/20 border border-sky-400/25 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload Photo
        </button>
        <button
          type="button"
          onClick={openCamera}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-slate-800/60 hover:bg-slate-800 border border-sky-400/15 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Camera className="w-3.5 h-3.5" />
          Camera
        </button>
        {isCustom && (
          <button
            type="button"
            onClick={() => {
              setImgFailed(false);
              onPhotoChange(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-400 hover:text-slate-200 border border-slate-700/80 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset
          </button>
        )}
      </div>

      {cameraError && (
        <p className="mt-2 text-xs text-amber-300 text-center max-w-xs">{cameraError}</p>
      )}

      {/* Subtle hologram intensity slider */}
      <label className="mt-3 flex items-center gap-3 text-xs text-slate-400">
        <span className="whitespace-nowrap">Projection</span>
        <input
          type="range"
          min={35}
          max={100}
          value={intensity}
          onChange={(e) => onIntensityChange(Number(e.target.value))}
          className="w-28 accent-sky-400 cursor-pointer"
        />
        <span className="font-mono tabular-nums text-slate-300 w-8 text-right">{intensity}%</span>
      </label>

      {/* Webcam capture modal */}
      {cameraOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <div className="w-full max-w-md rounded-xl border border-sky-400/25 bg-[#071126] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-[var(--font-display)] text-base font-semibold text-slate-100">
                Capture Hologram Portrait
              </h3>
              <button
                type="button"
                onClick={closeCamera}
                className="p-1.5 text-slate-400 hover:text-slate-100 rounded-md cursor-pointer"
                aria-label="Close camera"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-lg border border-sky-400/20 bg-[#030814]">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover scale-x-[-1]"
              />
              <div className="absolute inset-0 holo-scanlines opacity-25 pointer-events-none" />
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Your snapshot stays locally in your browser and is styled as an electric-blue hologram.
            </p>
            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={closeCamera}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white border border-slate-700 rounded-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureSnapshot}
                className="px-4 py-2 text-xs font-medium text-[#030814] bg-sky-400 hover:bg-sky-300 rounded-md transition-colors cursor-pointer"
              >
                Capture Photo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
