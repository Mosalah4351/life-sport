import React, { useEffect, useRef, useState } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import { useTranslation } from 'react-i18next';
import Spinner from '../atoms/Spinner';

/**
 * QR Scanner Component for Patient Check-in.
 * CHK-01, CHK-02: Scans patient QR code.
 */
const Scanner = ({ onScan, active = true }) => {
  const { t } = useTranslation();
  const [error, setError] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const scannerRef = useRef(null);
  const onScanRef = useRef(onScan);
  const containerId = 'qr-reader';

  // Keep ref current without re-running the scanner effect
  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  useEffect(() => {
    let isMounted = true;

    if (!active) {
      if (scannerRef.current) {
        try {
          const scanner = scannerRef.current;
          const isScanning = scanner.isScanning || (typeof scanner.getState === 'function' && scanner.getState() === 2);
          if (isScanning) {
            scanner.stop().catch(err => console.warn('Error stopping scanner:', err));
          }
        } catch (e) {}
      }
      return;
    }

    const startScanner = async () => {
      try {
        setInitializing(true);
        setError(null);
        
        const html5QrCode = new Html5Qrcode(containerId);
        scannerRef.current = html5QrCode;

        const config = {
          fps: 10,
          qrbox: { width: 250, height: 250 },
          aspectRatio: 1.0, 
          formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE]
        };

        await html5QrCode.start(
          { facingMode: "environment" },
          config,
          (decodedText) => {
            if (isMounted) onScanRef.current(decodedText);
          },
          () => {} // Ignore scan errors
        );
        
        if (!isMounted) {
          // Component unmounted while the camera was starting up.
          // Stop it immediately so it doesn't stay open in the background.
          html5QrCode.stop().then(() => {
            try { html5QrCode.clear(); } catch(e) {}
          }).catch(() => {});
        } else {
          setInitializing(false);
        }
      } catch (err) {
        console.error('Scanner Start Error:', err);
        // Only show error if we are still active
        if (isMounted && active) {
          setError(err.name === 'NotAllowedError' ? 'camera_denied' : 'scanner_error');
          setInitializing(false);
        }
      }
    };

    startScanner();

    return () => {
      isMounted = false;
      if (scannerRef.current) {
        const scanner = scannerRef.current;
        const isScanning = scanner.isScanning || (typeof scanner.getState === 'function' && scanner.getState() === 2);
        
        if (isScanning) {
          scanner.stop()
            .then(() => {
              try { scanner.clear(); } catch(e) {}
            })
            .catch(() => {
              // Silently ignore cleanup errors during unmount to prevent React flicker
            });
        } else {
          try { scanner.clear(); } catch(e) {}
        }
        scannerRef.current = null;
      }
    };
  }, [active]); // onScan kept current via ref; containerId is a module-level constant

  return (
    <div className="flex flex-col items-center justify-center w-full max-w-md mx-auto overflow-hidden rounded-xl border-2 border-slate-200 bg-slate-50 aspect-square relative">
      <div id={containerId} className="w-full h-full" />
      
      {initializing && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-50/80 z-10">
          <Spinner size="lg" />
          <p className="mt-4 text-slate-600 font-medium">{t('checkins.initializing_camera')}</p>
        </div>
      )}

      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-red-50 p-6 text-center z-20">
          <p className="text-red-600 font-bold text-lg mb-2">{t(`checkins.errors.${error}`)}</p>
          <p className="text-red-500 text-sm">{t('checkins.errors.use_manual_fallback')}</p>
        </div>
      )}

      {/* Decorative scan overlay */}
      {!initializing && !error && (
        <div className="absolute inset-0 pointer-events-none border-[40px] border-black/20 z-10 flex items-center justify-center">
          <div className="w-[250px] h-[250px] border-2 border-primary-500 rounded-lg relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-[2px] bg-primary-500 animate-scan-line shadow-[0_0_15px_rgba(37,99,235,0.8)]" />
          </div>
        </div>
      )}
    </div>
  );
};

export default Scanner;
