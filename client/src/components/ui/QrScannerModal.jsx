import { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, QrCode } from 'lucide-react';
import Modal from './Modal';
import { useHospital } from '../../context/HospitalContext';

export default function QrScannerModal({ isOpen, onClose }) {
  const { checkInViaQr } = useHospital();
  const [qrInput, setQrInput] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [scanning, setScanning] = useState(false);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (!isOpen || !cameraActive) return;

    let active = true;
    let rafId = null;

    async function startCamera() {
      try {
        setCameraError('');
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (!active) {
          stream.getTracks().forEach((tr) => tr.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }

        if ('BarcodeDetector' in window) {
          const detector = new window.BarcodeDetector({ formats: ['qr_code'] });
          const scanLoop = async () => {
            if (!active || !videoRef.current) return;
            try {
              const codes = await detector.detect(videoRef.current);
              if (codes.length > 0 && codes[0].rawValue) {
                setQrInput(codes[0].rawValue);
                setCameraActive(false);
                return;
              }
            } catch {
              // ignore frame read errors
            }
            rafId = requestAnimationFrame(scanLoop);
          };
          rafId = requestAnimationFrame(scanLoop);
        } else {
          setCameraError('Live QR auto-detection is not supported in this browser; paste QR code payload or token below.');
        }
      } catch {
        setCameraError('Camera access denied or unavailable. Paste the QR payload or token below.');
        setCameraActive(false);
      }
    }

    startCamera();

    return () => {
      active = false;
      if (rafId) cancelAnimationFrame(rafId);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [isOpen, cameraActive]);

  const handleVerify = async (e) => {
    e.preventDefault();
    if (!qrInput.trim()) return;
    setScanning(true);
    const res = await checkInViaQr(qrInput.trim());
    setScanning(false);
    if (res) {
      setQrInput('');
      setCameraActive(false);
      onClose();
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setCameraActive(false);
        onClose();
      }}
      title="QR Code Check-In Scanner"
      subtitle="Scan a patient's QR Check-In Pass or enter the token/QR payload to verify and check in."
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-navy-900">
            <Camera className="h-4 w-4 text-teal-600" />
            Camera QR Scanner
          </div>
          <button
            type="button"
            onClick={() => setCameraActive((prev) => !prev)}
            className="mq-btn-secondary text-xs py-1.5"
          >
            {cameraActive ? 'Stop Camera' : 'Enable Camera'}
          </button>
        </div>

        {cameraActive && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-black">
            <video ref={videoRef} className="h-52 w-full object-cover" muted playsInline />
          </div>
        )}

        {cameraError && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            {cameraError}
          </p>
        )}

        <form onSubmit={handleVerify} className="space-y-3">
          <div>
            <label className="mq-label">QR Payload or Token Number</label>
            <div className="relative">
              <QrCode className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                value={qrInput}
                onChange={(e) => setQrInput(e.target.value)}
                placeholder='Paste QR JSON payload or enter token (e.g., CRD-105)'
                className="mq-input pl-10 font-mono text-xs"
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="mq-btn-secondary">
              Cancel
            </button>
            <button type="submit" disabled={scanning} className="mq-btn-teal">
              <CheckCircle2 className="h-4 w-4" />
              {scanning ? 'Verifying...' : 'Verify & Check In'}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
