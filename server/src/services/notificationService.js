import nodemailer from 'nodemailer';
import admin from 'firebase-admin';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import env from '../config/env.js';
import { emitToUser } from './realtimeService.js';

let mailTransporter = null;
let firebaseInitialized = false;

function getMailTransporter() {
  if (!env.email.enabled) return null;
  if (!mailTransporter) {
    mailTransporter = nodemailer.createTransport({
      host: env.email.host,
      port: env.email.port,
      secure: env.email.port === 465,
      auth: {
        user: env.email.user,
        pass: env.email.pass,
      },
    });
  }
  return mailTransporter;
}

function getFirebaseMessaging() {
  if (!env.firebase.enabled) return null;
  if (!firebaseInitialized) {
    try {
      if (!admin.apps.length) {
        admin.initializeApp({
          credential: admin.credential.cert({
            projectId: env.firebase.projectId,
            clientEmail: env.firebase.clientEmail,
            privateKey: env.firebase.privateKey,
          }),
        });
      }
      firebaseInitialized = true;
    } catch (err) {
      console.warn('Firebase Admin initialization skipped:', err.message);
      return null;
    }
  }
  return admin.messaging();
}

export function getNotificationChannelsStatus() {
  return {
    inApp: true,
    socketIo: true,
    email: env.email.enabled,
    pushFcm: env.firebase.enabled,
  };
}

/**
 * Multi-channel notification dispatcher:
 * 1. In-app MongoDB Notification + real-time Socket.IO
 * 2. Optional Nodemailer email (gracefully skipped if SMTP env vars are missing)
 * 3. Optional Firebase Cloud Messaging push (gracefully skipped if Firebase creds are missing)
 * Note: Never pass clinical diagnoses or medical record contents into notification messages.
 */
export async function sendNotification({
  recipientUserId,
  title,
  message,
  type = 'queue',
  relatedAppointment = null,
}) {
  if (!recipientUserId) return null;

  const notification = await Notification.create({
    recipient: recipientUserId,
    title,
    message,
    type,
    relatedAppointment: relatedAppointment || undefined,
    deliveryChannel: env.email.enabled ? 'email' : 'in-app',
  });

  emitToUser(recipientUserId, 'notification:new', {
    id: notification._id,
    title: notification.title,
    message: notification.message,
    type: notification.type,
    isRead: notification.isRead,
    createdAt: notification.createdAt,
  });

  // Optional external channels (non-blocking graceful fallback)
  try {
    const recipient = await User.findById(recipientUserId).select('email name emailNotificationsEnabled +fcmTokens');
    if (recipient) {
      const transporter = getMailTransporter();
      if (transporter && recipient.email && recipient.emailNotificationsEnabled !== false) {
        await transporter.sendMail({
          from: env.email.from,
          to: recipient.email,
          subject: `[MediQueue] ${title}`,
          text: `Hello ${recipient.name || 'Patient'},\n\n${message}\n\n— MediQueue Smart Care`,
        });
      }

      const messaging = getFirebaseMessaging();
      if (messaging && Array.isArray(recipient.fcmTokens) && recipient.fcmTokens.length > 0) {
        await messaging.sendEachForMulticast({
          tokens: recipient.fcmTokens,
          notification: { title, body: message },
          data: { type, notificationId: notification._id.toString() },
        });
      }
    }
  } catch (err) {
    console.warn('External notification dispatch skipped:', err.message);
  }

  return notification;
}
