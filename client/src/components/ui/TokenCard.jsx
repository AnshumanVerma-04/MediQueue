import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Activity, Clock, MapPin, QrCode, Sparkles, Stethoscope, Users } from 'lucide-react';
import Badge from './Badge';
import Modal from './Modal';
import { useHospital } from '../../context/HospitalContext';
import { useLanguage } from '../../context/LanguageContext';
import { hospitalApi } from '../../services/hospitalService';

export default function TokenCard({
  appointment,
  currentServingToken = null,
  patientsAhead = null,
  doctorAvailability = null,
  prediction = null,
  compact = false,
}) {
  const { isLiveBackend } = useHospital();
  const { t } = useLanguage();
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [qrPayloadText, setQrPayloadText] = useState('');
  const [qrOpen, setQrOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadQr() {
      if (!appointment?.id) return;
      try {
        if (isLiveBackend) {
          const res = await hospitalApi.getAppointmentQr(appointment.id);
          if (active && res?.dataUrl) {
            setQrDataUrl(res.dataUrl);
            setQrPayloadText(res.qrPayload || appointment.tokenNumber);
            return;
          }
        }
        const fallbackPayload = JSON.stringify({
          aid: appointment.id,
          tok: appointment.tokenNumber,
          dt: appointment.date,
        });
        const url = await QRCode.toDataURL(fallbackPayload, {
          width: 220,
          margin: 1,
          color: { dark: '#0E2246', light: '#FFFFFF' },
        });
        if (active) {
          setQrDataUrl(url);
          setQrPayloadText(fallbackPayload);
        }
      } catch {
        // Ignore QR generation errors
      }
    }
    loadQr();
    return () => {
      active = false;
    };
  }, [appointment?.id, appointment?.tokenNumber, appointment?.date, isLiveBackend]);

  if (!appointment) return null;

  const isInConsult =
    appointment.status === 'In Consultation' || appointment.status === 'In consultation';

  const resolvedAhead =
    patientsAhead !== null
      ? patientsAhead
      : isInConsult
      ? 0
      : Math.max(0, (appointment.queuePosition || 1) - 1);

  const predictedMins = prediction?.predictedMinutes ?? appointment.estimatedWaitMins;

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-navy-200/80 bg-gradient-to-br from-navy-800 via-navy-900 to-navy-800 text-white shadow-card">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-teal-400/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-10 left-10 h-32 w-32 rounded-full bg-ice-400/10 blur-2xl" />

        <div className={`relative ${compact ? 'p-5' : 'p-6'}`}>
          <div className="flex items-start justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-teal-300">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-400 animate-pulse" />
                {t('token.digitalToken')}
              </span>
              <h3 className="mt-3 font-mono text-3xl font-bold tracking-tight text-white">
                {appointment.tokenNumber}
              </h3>
              <p className="mt-0.5 text-xs text-slate-300">
                {appointment.department} · {appointment.date} at {appointment.timeSlot}
              </p>
            </div>

            <div className="flex flex-col items-end gap-2">
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-xl border border-white/20 bg-white p-1 transition-transform hover:scale-105"
                title={t('token.showQr')}
              >
                {qrDataUrl ? (
                  <img src={qrDataUrl} alt="Appointment QR Check-In" className="h-full w-full object-contain" />
                ) : (
                  <QrCode className="h-7 w-7 text-navy-900" />
                )}
              </button>
              {currentServingToken && (
                <span className="rounded-lg bg-white/10 px-2.5 py-1 font-mono text-[11px] font-bold text-teal-200">
                  {t('token.serving')}: {currentServingToken}
                </span>
              )}
            </div>
          </div>

          <div className="my-4 border-t border-dashed border-white/15" />

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl bg-white/5 p-3 border border-white/10">
              <div className="flex items-center gap-1.5 text-slate-300">
                <Stethoscope className="h-3.5 w-3.5 text-teal-300" />
                {t('token.doctor')}
              </div>
              <p className="mt-1 font-semibold text-white truncate">{appointment.doctorName}</p>
              {doctorAvailability && (
                <p className="mt-0.5 text-[10px] text-teal-300">{doctorAvailability}</p>
              )}
            </div>

            <div className="rounded-xl bg-white/5 p-3 border border-white/10">
              <div className="flex items-center gap-1.5 text-slate-300">
                <MapPin className="h-3.5 w-3.5 text-teal-300" />
                {t('token.room')}
              </div>
              <p className="mt-1 font-semibold text-white">{appointment.room}</p>
            </div>

            <div className="rounded-xl bg-white/5 p-3 border border-white/10">
              <div className="flex items-center gap-1.5 text-slate-300">
                <Users className="h-3.5 w-3.5 text-teal-300" />
                {t('token.ahead')}
              </div>
              <p className="mt-1 font-semibold text-white">
                {isInConsult ? '0 (Active)' : `${resolvedAhead} patient${resolvedAhead === 1 ? '' : 's'}`}
              </p>
            </div>

            <div className="rounded-xl bg-teal-500/20 p-3 border border-teal-400/30">
              <div className="flex items-center gap-1.5 text-teal-200">
                <Clock className="h-3.5 w-3.5" />
                {t('token.approxWait')}
              </div>
              <p className="mt-1 font-semibold text-white">
                {isInConsult
                  ? t('token.yourTurn')
                  : predictedMins != null
                  ? `~${predictedMins} mins`
                  : 'Scheduled'}
              </p>
            </div>
          </div>

          {prediction?.expectedWindow && !isInConsult && (
            <div className="mt-3 rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-teal-200 font-semibold">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t('token.expectedWindow')}: {prediction.expectedWindow.expectedStartTime} –{' '}
                  {prediction.expectedWindow.expectedEndTime}
                </span>
                {prediction.uncertainty?.hasSufficientData && (
                  <span className="text-[11px] text-slate-300">
                    ±{prediction.uncertainty.marginMinutes}m ({prediction.uncertainty.sampleSize} visits)
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 text-slate-300">
              <Activity className="h-3.5 w-3.5 text-teal-300" />
              Patient: <strong className="text-white">{appointment.patientName}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQrOpen(true)}
                className="rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-white/20"
              >
                {t('token.showQr')}
              </button>
              <Badge status={appointment.status} dot />
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={qrOpen}
        onClose={() => setQrOpen(false)}
        title={`QR Check-In Pass · ${appointment.tokenNumber}`}
        subtitle="Present this QR code at the hospital reception desk for instant check-in."
        size="sm"
      >
        <div className="flex flex-col items-center space-y-4 py-2 text-center">
          {qrDataUrl && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-soft">
              <img src={qrDataUrl} alt="Appointment QR" className="h-52 w-52" />
            </div>
          )}
          <div className="text-xs text-slate-500 space-y-1">
            <p className="font-bold text-navy-900">
              {appointment.doctorName} · {appointment.room}
            </p>
            <p>
              {appointment.date} at {appointment.timeSlot}
            </p>
            {qrPayloadText && (
              <p className="mt-2 rounded-lg bg-slate-100 px-2 py-1 font-mono text-[10px] text-slate-500 break-all">
                {qrPayloadText}
              </p>
            )}
          </div>
        </div>
      </Modal>
    </>
  );
}
