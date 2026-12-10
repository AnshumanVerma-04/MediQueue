import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from './AuthContext';
import { hospitalApi } from '../services/hospitalService';
import { connectSocket, disconnectSocket } from '../services/socket';

const HospitalContext = createContext(null);

function mapApiDepartment(d) {
  return {
    id: d._id || d.id,
    name: d.name,
    code: d.code,
    floor: [d.floor, d.wing].filter(Boolean).join(' · ') || 'Floor 1',
    head: d.headDoctor?.user?.name || d.head || 'Department Lead',
    doctorsCount: d.doctorsCount ?? 0,
    avgWaitMins: d.avgWaitMinutes ?? 12,
    activeQueue: d.activeQueue ?? 0,
    status: d.status || 'Operational',
    description: d.description || '',
    services: d.services || [],
  };
}

function mapApiDoctor(doc) {
  const name = doc.user?.name || doc.name || 'Doctor';
  const initials = name
    .replace(/^Dr\.\s*/i, '')
    .split(' ')
    .filter(Boolean)
    .map((p) => p[0]?.toUpperCase())
    .slice(0, 2)
    .join('');

  return {
    id: doc._id || doc.id,
    userId: doc.user?._id || doc.userId,
    name,
    departmentId: doc.department?._id || doc.departmentId,
    department: doc.department?.name || doc.department || 'General',
    specialty: doc.specialty || 'Specialist',
    experience: doc.experienceYears ?? doc.experience ?? 5,
    rating: doc.rating ?? 4.9,
    reviews: doc.reviews ?? 0,
    room: doc.roomNumber || doc.room || 'Room 101',
    fee: doc.consultationFee ?? doc.fee ?? 120,
    avatarInitials: initials || 'DR',
    availabilityStatus: doc.availabilityStatus || 'Available',
    delayMinutes: doc.delayMinutes ?? 0,
    delayReason: doc.delayReason || '',
    avgConsultMins: doc.avgConsultMinutes ?? 15,
    bio: doc.bio || '',
    slots: doc.slots || [],
    bookedSlots: doc.bookedSlots || [],
    availableSlots: doc.availableSlots || [],
    availableDates: doc.availableDates || [],
    breaks: doc.breaks || [],
  };
}

function mapApiAppointment(apt) {
  return {
    id: apt._id || apt.id,
    tokenNumber: apt.tokenNumber,
    patientId: apt.patient?._id || apt.patientId,
    patientName: apt.patient?.user?.name || apt.patientName || 'Patient',
    patientMrn: apt.patient?.mrn || apt.patientMrn || '',
    doctorId: apt.doctor?._id || apt.doctorId,
    doctorName: apt.doctor?.user?.name || apt.doctorName || 'Doctor',
    department: apt.department?.name || apt.department || 'General',
    room: apt.doctor?.roomNumber || apt.room || 'Room 101',
    date: apt.date,
    timeSlot: apt.timeSlot,
    type: apt.visitType || apt.type || 'Scheduled',
    priority: apt.priority || 'Normal',
    reason: apt.reason || 'Outpatient consultation',
    status: apt.status,
    queuePosition: apt.queuePosition ?? null,
    estimatedWaitMins: apt.estimatedWaitMinutes ?? apt.estimatedWaitMins ?? null,
    checkedInAt: apt.checkedInAt
      ? new Date(apt.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : null,
  };
}

function mapApiPatient(p) {
  return {
    id: p._id || p.id,
    mrn: p.mrn,
    name: p.user?.name || p.name || 'Patient',
    age: p.age || 30,
    gender: p.gender || 'Prefer not to say',
    bloodGroup: p.bloodGroup || 'Unknown',
    phone: p.phone || p.user?.phone || '',
    email: p.user?.email || p.email || '',
    address: p.address || '',
    emergencyContact:
      typeof p.emergencyContact === 'object'
        ? [p.emergencyContact.name, p.emergencyContact.phone].filter(Boolean).join(' · ')
        : p.emergencyContact || '',
    allergies: Array.isArray(p.allergies) ? p.allergies.join(', ') || 'None reported' : p.allergies || 'None reported',
    lastVisit: p.lastVisitAt ? String(p.lastVisitAt).slice(0, 10) : '—',
  };
}

export function HospitalProvider({ children }) {
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [staff, setStaff] = useState([]);
  const [breaks, setBreaks] = useState([]);
  const [waitlistEntries, setWaitlistEntries] = useState([]);
  const [rescheduleOffers, setRescheduleOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [liveQueueState, setLiveQueueState] = useState({
    activeQueue: null,
    roomBoard: [],
    doctorQueue: [],
    allQueues: [],
    currentServingToken: null,
    connected: false,
  });

  const [systemSettings, setSystemSettings] = useState({
    hospitalName: 'MediQueue Medical Center',
    defaultConsultMins: 15,
    maxWalkInsPerHour: 10,
    autoNotifyQueueThreshold: 2,
    smsRemindersEnabled: true,
    allowSameDayReschedule: true,
    maintenanceMode: false,
  });

  const syncPublicData = useCallback(async () => {
    try {
      setError(null);
      const [deptRes, docRes] = await Promise.all([
        hospitalApi.getDepartments(),
        hospitalApi.getDoctors(),
      ]);
      if (deptRes?.departments) setDepartments(deptRes.departments.map(mapApiDepartment));
      if (docRes?.doctors) {
        const mappedDocs = docRes.doctors.map(mapApiDoctor);
        setDoctors(mappedDocs);
        if (user?.role === 'doctor') {
          const me = mappedDocs.find((d) => d.userId === user.id || d.id === user.doctorProfile?._id);
          if (me?.breaks) {
            setBreaks(
              me.breaks.map((b) => ({
                id: b._id,
                doctorId: me.id,
                label: b.label,
                start: b.start,
                end: b.end,
                active: b.isActive,
              }))
            );
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to reach MediQueue API.');
    }
  }, [user?.id, user?.role, user?.doctorProfile?._id]);

  const syncFromBackend = useCallback(async () => {
    setLoading(true);
    await syncPublicData();

    if (!isAuthenticated) {
      setAppointments([]);
      setNotifications([]);
      setPatients([]);
      setStaff([]);
      setWaitlistEntries([]);
      setRescheduleOffers([]);
      setLoading(false);
      return;
    }

    try {
      const [aptRes, notifRes] = await Promise.all([
        hospitalApi.getAppointments(),
        hospitalApi.getNotifications(),
      ]);

      if (aptRes?.appointments) setAppointments(aptRes.appointments.map(mapApiAppointment));
      if (notifRes?.notifications) {
        setNotifications(
          notifRes.notifications.map((n) => ({
            id: n._id,
            title: n.title,
            message: n.message,
            time: new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            type: n.type,
            read: n.isRead,
          }))
        );
      }

      if (user.role === 'patient') {
        const [qRes, wlRes, roRes] = await Promise.all([
          hospitalApi.getMyQueue(),
          hospitalApi.getMyWaitlist().catch(() => ({ entries: [] })),
          hospitalApi.getMyRescheduleOffers().catch(() => ({ offers: [] })),
        ]);
        setLiveQueueState((prev) => ({
          ...prev,
          activeQueue: qRes.activeQueue || null,
          roomBoard: qRes.roomBoard || [],
          currentServingToken: qRes.activeQueue?.currentServingToken || null,
        }));
        setWaitlistEntries(wlRes.entries || []);
        setRescheduleOffers(roRes.offers || []);
      } else if (user.role === 'doctor') {
        const [qRes, pRes] = await Promise.all([
          hospitalApi.getDoctorQueue(),
          hospitalApi.getPatients(),
        ]);
        setLiveQueueState((prev) => ({ ...prev, doctorQueue: qRes.queue || [] }));
        if (pRes?.patients) setPatients(pRes.patients.map(mapApiPatient));
      } else if (user.role === 'receptionist' || user.role === 'admin') {
        const [qRes, pRes] = await Promise.all([
          hospitalApi.getAllQueues(),
          hospitalApi.getPatients(),
        ]);
        setLiveQueueState((prev) => ({ ...prev, allQueues: qRes.queue || [] }));
        if (pRes?.patients) setPatients(pRes.patients.map(mapApiPatient));

        if (user.role === 'admin') {
          const [usersRes, settingsRes] = await Promise.all([
            hospitalApi.getUsers({ role: 'receptionist,admin' }).catch(() => ({ users: [] })),
            hospitalApi.getSystemSettings().catch(() => ({ settings: null })),
          ]);
          if (usersRes?.users) {
            setStaff(
              usersRes.users.map((u) => ({
                id: u._id,
                name: u.name,
                role: u.role === 'admin' ? 'Administrator' : 'Receptionist',
                desk: u.role === 'admin' ? 'Admin Suite' : 'Front Desk',
                shift: '08:00 AM – 04:00 PM',
                status: u.isActive ? 'On Duty' : 'Offline',
                email: u.email,
              }))
            );
          }
          if (settingsRes?.settings) {
            setSystemSettings(settingsRes.settings);
          }
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Error synchronizing hospital data.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.role, syncPublicData]);

  useEffect(() => {
    syncFromBackend();

    if (!isAuthenticated) {
      disconnectSocket();
      setLiveQueueState((prev) => ({ ...prev, connected: false }));
      return;
    }

    const socket = connectSocket(user?.token);

    socket.on('connect', () => {
      setLiveQueueState((prev) => ({ ...prev, connected: true }));
    });

    socket.on('disconnect', () => {
      setLiveQueueState((prev) => ({ ...prev, connected: false }));
    });

    socket.on('queue:updated', (payload) => {
      setLiveQueueState((prev) => ({
        ...prev,
        roomBoard: payload.board || prev.roomBoard,
        currentServingToken: payload.currentServingToken ?? prev.currentServingToken,
      }));
      setDoctors((prev) =>
        prev.map((d) =>
          d.id === payload.doctorId
            ? {
                ...d,
                availabilityStatus: payload.doctorAvailability || d.availabilityStatus,
                delayMinutes: payload.delayMinutes ?? d.delayMinutes,
                delayReason: payload.delayReason ?? d.delayReason,
              }
            : d
        )
      );
      syncFromBackend();
    });

    socket.on('queue:personal_update', (payload) => {
      setLiveQueueState((prev) => ({
        ...prev,
        currentServingToken: payload.currentServingToken ?? prev.currentServingToken,
        activeQueue: prev.activeQueue
          ? {
              ...prev.activeQueue,
              position: payload.position,
              patientsAhead: payload.patientsAhead,
              estimatedWaitMinutes: payload.estimatedWaitMinutes,
              prediction: payload.prediction || prev.activeQueue.prediction,
              status: payload.queueStatus,
              currentServingToken: payload.currentServingToken,
            }
          : prev.activeQueue,
      }));
    });

    socket.on('queue:turn_approaching', (payload) => {
      toast(`Your turn is approaching (${payload.tokenNumber}) · ~${payload.estimatedWaitMinutes} mins`, {
        icon: '🔔',
      });
    });

    socket.on('consultation:started', (payload) => {
      toast.success(`Consultation started for ${payload.tokenNumber} in ${payload.roomNumber}`);
      syncFromBackend();
    });

    socket.on('consultation:completed', (payload) => {
      toast.success(`Consultation completed (${payload.tokenNumber})`);
      syncFromBackend();
    });

    socket.on('doctor:delay', () => syncFromBackend());
    socket.on('doctor:availability_changed', () => syncFromBackend());
    socket.on('appointment:status_changed', () => syncFromBackend());

    socket.on('notification:new', (notif) => {
      setNotifications((prev) => [
        {
          id: notif.id || `notif-${Date.now()}`,
          title: notif.title,
          message: notif.message,
          time: 'Just now',
          type: notif.type || 'queue',
          read: false,
        },
        ...prev,
      ]);
    });

    socket.on('waitlist:offer', () => {
      toast.success('A cancelled slot opened on your Smart Waiting List!');
      syncFromBackend();
    });

    socket.on('reschedule:offer', () => {
      toast('Schedule change detected. Alternative slots recommended.', { icon: '📅' });
      syncFromBackend();
    });

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated, user?.token, syncFromBackend]);

  const fetchDoctorSlots = async (doctorId, date) => {
    return hospitalApi.getDoctorSlots(doctorId, date);
  };

  const getWaitPrediction = async (doctorId, date) => {
    return hospitalApi.getWaitPrediction(doctorId, date);
  };

  const bookAppointment = async ({ patientId, doctorId, date, timeSlot, reason, type = 'Scheduled', priority = 'Normal' }) => {
    try {
      const res = await hospitalApi.createAppointment({
        patientId,
        doctorId,
        date,
        timeSlot,
        reason,
        visitType: type,
        priority,
      });
      await syncFromBackend();
      const mapped = mapApiAppointment(res.appointment);
      toast.success(`Booked! Digital Token ${mapped.tokenNumber} issued.`);
      return mapped;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to book appointment.');
      return null;
    }
  };

  const cancelAppointment = async (appointmentId, reason = 'Cancelled by request') => {
    try {
      await hospitalApi.cancelAppointment(appointmentId, reason);
      await syncFromBackend();
      toast.success('Appointment cancelled.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Cancellation failed.');
    }
  };

  const markNoShow = async (appointmentId) => {
    try {
      await hospitalApi.updateAppointmentStatus(appointmentId, 'No-Show');
      await syncFromBackend();
      toast('Patient marked as No-Show.', { icon: '⚠️' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to mark No-Show.');
    }
  };

  const rescheduleAppointment = async (appointmentId, newDate, newSlot) => {
    try {
      await hospitalApi.rescheduleAppointment(appointmentId, { date: newDate, timeSlot: newSlot });
      await syncFromBackend();
      toast.success(`Rescheduled to ${newDate} · ${newSlot}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to reschedule.');
    }
  };

  const checkInPatient = async (appointmentId, priority = 'Normal') => {
    try {
      await hospitalApi.checkInAppointment(appointmentId, priority);
      await syncFromBackend();
      toast.success('Patient checked in and added to active queue.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Check-in failed.');
    }
  };

  const checkInViaQr = async (qrInput) => {
    try {
      const res = await hospitalApi.checkInViaQr(qrInput);
      await syncFromBackend();
      toast.success(`QR verified! ${res.appointment?.tokenNumber || ''} checked in.`);
      return res;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid QR check-in code.');
      return null;
    }
  };

  const updateQueuePriority = async (appointmentId, priority) => {
    const queueEntry = liveQueueState.allQueues.find(
      (q) => q.appointment === appointmentId || q.appointment?._id === appointmentId
    );
    if (!queueEntry?._id) {
      toast.error('Queue entry not found for priority update.');
      return;
    }
    try {
      await hospitalApi.updateQueueEntry(queueEntry._id, { priority });
      await syncFromBackend();
      toast.success(`Queue priority updated to ${priority}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Priority update denied.');
    }
  };

  const startConsultation = async (appointmentId) => {
    try {
      await hospitalApi.updateAppointmentStatus(appointmentId, 'In Consultation');
      await syncFromBackend();
      toast.success('Consultation started.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to start consultation.');
    }
  };

  const completeConsultation = async (appointmentId) => {
    try {
      await hospitalApi.updateAppointmentStatus(appointmentId, 'Completed');
      await syncFromBackend();
      toast.success('Consultation completed. Next patient notified.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to complete consultation.');
    }
  };

  const updateDoctorStatus = async (_doctorId, availabilityStatus) => {
    try {
      await hospitalApi.updateMyAvailability({ availabilityStatus });
      await syncFromBackend();
      toast.success(`Availability updated to ${availabilityStatus}`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update availability.');
    }
  };

  const reportDoctorDelay = async (_doctorId, delayMinutes, delayReason) => {
    try {
      await hospitalApi.reportDoctorDelay({ delayMinutes: Number(delayMinutes), delayReason });
      await syncFromBackend();
      toast.success(`Delay of ${delayMinutes} mins broadcasted to queued patients.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to report delay.');
    }
  };

  const addDoctorBreak = async (_doctorId, label, start, end) => {
    try {
      await hospitalApi.addDoctorBreak({ label, start, end });
      await syncFromBackend();
      toast.success('Break window scheduled.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add break.');
    }
  };

  const toggleBreakActive = async (breakId) => {
    try {
      await hospitalApi.toggleDoctorBreak(breakId);
      await syncFromBackend();
      toast.success('Break status updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to update break.');
    }
  };

  const registerNewPatient = async (patientData) => {
    try {
      const res = await hospitalApi.registerPatientByDesk(patientData);
      await syncFromBackend();
      const mapped = mapApiPatient(res.patient);
      toast.success(`Patient registered (${mapped.mrn}).`);
      return mapped;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Patient registration failed.');
      return null;
    }
  };

  const updatePatientProfile = async (_patientId, updates) => {
    try {
      await hospitalApi.updateMyPatientProfile(updates);
      await syncFromBackend();
      toast.success('Profile updated.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Profile update failed.');
    }
  };

  const addDepartment = async (dept) => {
    try {
      await hospitalApi.createDepartment(dept);
      await syncFromBackend();
      toast.success(`${dept.name} department added.`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to add department.');
    }
  };

  const addDoctor = async (docPayload) => {
    try {
      await hospitalApi.createDoctor(docPayload);
      await syncFromBackend();
      toast.success(`${docPayload.name} onboarded.`);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to onboard doctor.');
      return false;
    }
  };

  const addStaffMember = async (memberPayload) => {
    try {
      await hospitalApi.createStaffUser(memberPayload);
      await syncFromBackend();
      toast.success(`${memberPayload.name} added to staff roster.`);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to create staff account.');
      return false;
    }
  };

  const joinWaitlist = async ({ doctorId, preferredDate, preferredSlots = [], reason }) => {
    try {
      const res = await hospitalApi.joinWaitlist({ doctorId, preferredDate, preferredSlots, reason });
      await syncFromBackend();
      toast.success('Added to Smart Waiting List.');
      return res.waitlistEntry;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to join waiting list.');
      return null;
    }
  };

  const acceptWaitlistOffer = async (offerId) => {
    try {
      await hospitalApi.acceptWaitlistOffer(offerId);
      await syncFromBackend();
      toast.success('Slot claimed and appointment confirmed!');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Offer no longer available.');
      return false;
    }
  };

  const rejectWaitlistOffer = async (offerId) => {
    try {
      await hospitalApi.rejectWaitlistOffer(offerId);
      await syncFromBackend();
      toast('Offer declined.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to decline offer.');
    }
  };

  const respondRescheduleOffer = async (offerId, decision, optionIndex = 0) => {
    try {
      await hospitalApi.respondRescheduleOffer(offerId, { decision, optionIndex });
      await syncFromBackend();
      toast.success(decision === 'accept' ? 'Reschedule confirmed!' : 'Offer declined.');
      return true;
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to respond to reschedule offer.');
      return false;
    }
  };

  const markNotificationRead = async (id) => {
    try {
      await hospitalApi.markNotificationRead(id);
    } catch {
      // Optimistic update still applies
    }
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsRead = async () => {
    try {
      await hospitalApi.markAllNotificationsRead();
    } catch {
      // Optimistic update still applies
    }
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    toast.success('All notifications marked as read.');
  };

  const updateSystemSettings = async (updates) => {
    try {
      const res = await hospitalApi.updateSystemSettings(updates);
      if (res?.settings) setSystemSettings(res.settings);
      toast.success('System settings saved to database.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to save system settings.');
    }
  };

  return (
    <HospitalContext.Provider
      value={{
        departments,
        doctors,
        patients,
        appointments,
        notifications,
        staff,
        breaks,
        systemSettings,
        liveQueueState,
        waitlistEntries,
        rescheduleOffers,
        loading,
        error,
        isLiveBackend: isAuthenticated,
        syncFromBackend,
        fetchDoctorSlots,
        getWaitPrediction,
        bookAppointment,
        cancelAppointment,
        markNoShow,
        rescheduleAppointment,
        checkInPatient,
        checkInViaQr,
        updateQueuePriority,
        startConsultation,
        completeConsultation,
        updateDoctorStatus,
        reportDoctorDelay,
        addDoctorBreak,
        toggleBreakActive,
        registerNewPatient,
        updatePatientProfile,
        addDepartment,
        addDoctor,
        addStaffMember,
        joinWaitlist,
        acceptWaitlistOffer,
        rejectWaitlistOffer,
        respondRescheduleOffer,
        markNotificationRead,
        markAllNotificationsRead,
        updateSystemSettings,
      }}
    >
      {children}
    </HospitalContext.Provider>
  );
}

export function useHospital() {
  const ctx = useContext(HospitalContext);
  if (!ctx) throw new Error('useHospital must be used inside HospitalProvider');
  return ctx;
}
