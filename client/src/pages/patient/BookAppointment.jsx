import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BellPlus, Calendar, CheckCircle2, Clock, MapPin, Search, Sparkles, Stethoscope } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import Badge from '../../components/ui/Badge';
import { EmptyState } from '../../components/ui/States';

export default function BookAppointment() {
  const { departments, doctors, bookAppointment, fetchDoctorSlots, getWaitPrediction, joinWaitlist } =
    useHospital();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedDept, setSelectedDept] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoctorId, setSelectedDoctorId] = useState(searchParams.get('doctor') || doctors[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [selectedSlot, setSelectedSlot] = useState('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [slotInfo, setSlotInfo] = useState({ bookedSlots: [], isWorkingDay: true });
  const [waitPrediction, setWaitPrediction] = useState(null);

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const deptOk = !selectedDept || doc.department === selectedDept;
      const queryOk =
        !searchQuery.trim() ||
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.specialty.toLowerCase().includes(searchQuery.toLowerCase());
      return deptOk && queryOk;
    });
  }, [doctors, selectedDept, searchQuery]);

  const activeDoctor = doctors.find((d) => d.id === selectedDoctorId) || filteredDoctors[0];

  useEffect(() => {
    let active = true;
    async function loadSlotsAndPrediction() {
      if (!activeDoctor?.id || !selectedDate) return;
      try {
        const [slotsRes, predRes] = await Promise.all([
          fetchDoctorSlots(activeDoctor.id, selectedDate),
          getWaitPrediction(activeDoctor.id, selectedDate),
        ]);
        if (active && slotsRes) {
          setSlotInfo({
            bookedSlots: slotsRes.bookedSlots || [],
            isWorkingDay: slotsRes.isWorkingDay !== false,
          });
        }
        if (active && predRes?.prediction) {
          setWaitPrediction(predRes.prediction);
        }
      } catch {
        // Fallback to doctor's current bookedSlots
      }
    }
    loadSlotsAndPrediction();
    return () => {
      active = false;
    };
  }, [activeDoctor?.id, selectedDate]);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!activeDoctor) {
      toast.error('Please select a doctor.');
      return;
    }
    if (!selectedSlot) {
      toast.error('Please choose an available appointment slot.');
      return;
    }

    setSubmitting(true);
    const created = await bookAppointment({
      patientId: user?.patientProfile?._id || user?.id || 'pat-1',
      patientName: user?.name || 'Aarav Sharma',
      patientMrn: user?.mrn || 'MQ-2026-0419',
      doctorId: activeDoctor.id,
      date: selectedDate,
      timeSlot: selectedSlot,
      reason: reason.trim() || 'Outpatient consultation',
    });
    setSubmitting(false);

    if (created) {
      navigate('/patient/appointments');
    }
  };

  const handleJoinWaitlist = async () => {
    if (!activeDoctor) return;
    await joinWaitlist({
      doctorId: activeDoctor.id,
      preferredDate: selectedDate,
      preferredSlots: [],
      reason: reason.trim() || 'Waitlist request for cancelled slot',
    });
  };

  const effectiveBookedSlots =
    slotInfo.bookedSlots.length > 0 ? slotInfo.bookedSlots : activeDoctor?.bookedSlots || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Find Doctor & Book Appointment</h1>
        <p className="text-sm text-slate-500">
          Select a department, view AI-ready wait estimates, reserve a slot, or join the Smart Waiting List.
        </p>
      </div>

      {/* Department Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedDept('')}
          className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all border ${
            selectedDept === ''
              ? 'bg-navy-700 text-white border-navy-700'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All Departments
        </button>
        {departments.map((dept) => (
          <button
            key={dept.id}
            type="button"
            onClick={() => setSelectedDept(dept.name)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all border ${
              selectedDept === dept.name
                ? 'bg-navy-700 text-white border-navy-700'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {dept.name}
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Doctor List & Search */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor by name or clinical specialty..."
              className="mq-input pl-10"
            />
          </div>

          {filteredDoctors.length === 0 ? (
            <EmptyState
              icon={Stethoscope}
              title="No doctors match this filter"
              description="Try choosing another department or clearing your search query."
            />
          ) : (
            <div className="space-y-3">
              {filteredDoctors.map((doc) => {
                const isSelected = activeDoctor?.id === doc.id;
                const openCount = doc.slots.filter((s) => !doc.bookedSlots.includes(s)).length;

                return (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      setSelectedDoctorId(doc.id);
                      setSelectedSlot('');
                    }}
                    className={`w-full text-left rounded-2xl border p-5 transition-all ${
                      isSelected
                        ? 'border-teal-500 bg-teal-50/40 ring-4 ring-teal-500/10 shadow-card'
                        : 'border-slate-200 bg-white hover:border-slate-300 shadow-soft'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-700 to-teal-600 font-bold text-white">
                          {doc.avatarInitials}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-bold text-navy-900">{doc.name}</h3>
                            {isSelected && <CheckCircle2 className="h-4 w-4 text-teal-600" />}
                          </div>
                          <p className="text-xs font-semibold text-teal-700">
                            {doc.department} · {doc.specialty}
                          </p>
                        </div>
                      </div>
                      <Badge status={doc.availabilityStatus} dot />
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5" /> {doc.room}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5" /> {openCount} slots available
                      </span>
                      <span className="font-bold text-navy-900">${doc.fee}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Slot Picker, Wait Prediction & Waitlist */}
        <form onSubmit={handleBook} className="lg:col-span-5 mq-card p-6 space-y-5 sticky top-24">
          {activeDoctor ? (
            <>
              <div className="border-b border-slate-100 pb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-600">Booking Summary</p>
                <h2 className="mt-1 text-lg font-bold text-navy-900">{activeDoctor.name}</h2>
                <p className="text-xs text-slate-500">
                  {activeDoctor.department} · {activeDoctor.room} · ${activeDoctor.fee}
                </p>
              </div>

              {waitPrediction && (
                <div className="rounded-xl border border-ice-200 bg-ice-50/70 p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 font-bold text-navy-900">
                      <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                      Predicted Wait: ~{waitPrediction.predictedMinutes} mins
                    </span>
                    <span className="rounded-md bg-white px-2 py-0.5 font-mono text-[10px] font-semibold text-navy-700 border border-ice-200">
                      {waitPrediction.expectedWindow?.expectedStartTime} –{' '}
                      {waitPrediction.expectedWindow?.expectedEndTime}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600">{waitPrediction.uncertainty?.note}</p>
                </div>
              )}

              <div>
                <label className="mq-label">Appointment Date</label>
                <div className="relative">
                  <Calendar className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                  <input
                    type="date"
                    value={selectedDate}
                    min={todayStr}
                    onChange={(e) => {
                      setSelectedDate(e.target.value);
                      setSelectedSlot('');
                    }}
                    className="mq-input pl-10"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="mq-label mb-0">Available Appointment Slots</label>
                  <span className="text-[11px] text-slate-400">{activeDoctor.avgConsultMins}-min windows</span>
                </div>
                {!slotInfo.isWorkingDay ? (
                  <p className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                    Doctor is not scheduled on this date. Please select another day.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {activeDoctor.slots.map((slot) => {
                      const isBooked = effectiveBookedSlots.includes(slot);
                      const active = selectedSlot === slot;
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setSelectedSlot(slot)}
                          className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-all ${
                            isBooked
                              ? 'border-slate-100 bg-slate-50 text-slate-300 line-through cursor-not-allowed'
                              : active
                              ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-navy-400 hover:bg-ice-50'
                          }`}
                        >
                          {slot}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="mq-label">Reason for Visit (Optional)</label>
                <textarea
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Briefly describe symptoms or follow-up notes..."
                  className="mq-input"
                />
              </div>

              <div className="space-y-2">
                <button type="submit" disabled={submitting} className="mq-btn-primary w-full py-3">
                  {submitting ? 'Reserving Slot...' : 'Confirm Appointment & Issue Token'}
                </button>
                <button
                  type="button"
                  onClick={handleJoinWaitlist}
                  className="mq-btn-secondary w-full py-2.5 text-xs"
                >
                  <BellPlus className="h-3.5 w-3.5 text-teal-600" />
                  {t('waitlist.joinBtn')} ({selectedDate})
                </button>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">Select a specialist on the left to view open slots.</p>
          )}
        </form>
      </div>
    </div>
  );
}
