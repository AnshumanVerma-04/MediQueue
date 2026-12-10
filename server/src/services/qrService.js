import crypto from 'crypto';
import QRCode from 'qrcode';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

function signQrPayload(dataString) {
  return crypto
    .createHmac('sha256', env.jwtSecret)
    .update(dataString)
    .digest('hex')
    .slice(0, 16);
}

export async function generateAppointmentQrCode(appointment) {
  const core = `${appointment._id.toString()}|${appointment.tokenNumber}|${appointment.date}`;
  const sig = signQrPayload(core);
  const qrPayload = JSON.stringify({
    v: 1,
    aid: appointment._id.toString(),
    tok: appointment.tokenNumber,
    dt: appointment.date,
    sig,
  });

  const dataUrl = await QRCode.toDataURL(qrPayload, {
    width: 220,
    margin: 1,
    color: {
      dark: '#0E2246',
      light: '#FFFFFF',
    },
  });

  return { qrPayload, dataUrl };
}

export function verifyAppointmentQrPayload(rawPayload) {
  let parsed;
  try {
    parsed = typeof rawPayload === 'string' ? JSON.parse(rawPayload) : rawPayload;
  } catch {
    throw new ApiError(400, 'Invalid QR code format.');
  }

  if (!parsed?.aid || !parsed?.tok || !parsed?.dt || !parsed?.sig) {
    throw new ApiError(400, 'Incomplete QR check-in payload.');
  }

  const expectedSig = signQrPayload(`${parsed.aid}|${parsed.tok}|${parsed.dt}`);
  if (parsed.sig !== expectedSig) {
    throw new ApiError(403, 'QR code signature verification failed.');
  }

  return {
    appointmentId: parsed.aid,
    tokenNumber: parsed.tok,
    date: parsed.dt,
  };
}
