import { useEffect, useState } from 'react';
import { CalendarPlus, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import { useHospital } from '../../context/HospitalContext';
import TokenCard from '../../components/ui/TokenCard';

export default function ReceptionistBook() {
  const { patients, doctors, bookAppointment, fetchDoctorSlots } = useHospital();

  const todayStr = new Date().toISOString().slice(0, 10);
  const [patientId, setPatientId] = useState(patients[0]?.id || '');
  const [doctorId, setDoctorId] = useState(doctors[0]?.id || '');
  const [date, setDate] = useState(todayStr);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [issuedToken, setIssuedToken] = useState(null);
  const [bookedSlots, setBookedSlots] = useState([]);

  useEffect(() => {
    if (!patientId && patients[0]?.id) setPatientId(patients[0].id);
  }, [patients, patientId]);

  useEffect(() => {
    if (!doctorId && doctors[0]?.id) setDoctorId(doctors[0].id);
  }, [doctors, doctorId]);

  useEffect(() => {
    let active = true;
    async function loadSlots() {
      if (!doctorId || !date) return;
      try {
        const res = await fetchDoctorSlots(doctorId, date);
        if (active && res) setBookedSlots(res.bookedSlots || []);
      } catch {
        setBookedSlots([]);
      }
    }
    loadSlots();
    return () => {
      active = false;
    };
  }, [doctorId, date, fetchDoctorSlots]);

  const selectedPatient = patients.find((p) => p.id === patientId);
  const selectedDoctor = doctors.find((d) => d.id === doctorId);

  const handleBook = async (e) => {
    e.preventDefault();
    if (!selectedPatient || !selectedDoctor || !slot) {
      toast.error('Select a patient, doctor, and open time slot.');
      return;
    }

    const apt = await bookAppointment({
      patientId: selectedPatient.id,
      patientName: selectedPatient.name,
      patientMrn: selectedPatient.mrn,
      doctorId: selectedDoctor.id,
      date,
      timeSlot: slot,
      reason: reason || 'Desk-booked outpatient visit',
      type: 'Scheduled',
    });

    if (apt) {
      setIssuedToken(apt);
      setSlot('');
      setReason('');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-navy-900">Book Appointment & Generate Token</h1>
        <p className="text-sm text-slate-500">
          Schedule consultations on behalf of patients and issue immediate token slips.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <form onSubmit={handleBook} className="lg:col-span-7 mq-card p-6 space-y-4">
          <div>
            <label className="mq-label">Select Registered Patient</label>
            <select value={patientId} onChange={(e) => setPatientId(e.target.value)} className="mq-input">
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.mrn}) · {p.phone}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mq-label">Doctor & Department</label>
              <select
                value={doctorId}
                onChange={(e) => {
                  setDoctorId(e.target.value);
                  setSlot('');
                }}
                className="mq-input"
              >
                {doctors.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.department})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mq-label">Date</label>
              <input
                type="date"
                value={date}
                min={todayStr}
                onChange={(e) => {
                  setDate(e.target.value);
                  setSlot('');
                }}
                className="mq-input"
              />
            </div>
          </div>

          <div>
            <label className="mq-label">Select Available Slot</label>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {(selectedDoctor?.slots || []).map((s) => {
                const taken = bookedSlots.includes(s);
                return (
                  <button
                    key={s}
                    type="button"
                    disabled={taken}
                    onClick={() => setSlot(s)}
                    className={`rounded-xl border py-2 text-xs font-semibold transition-all ${
                      taken
                        ? 'border-slate-100 bg-slate-50 text-slate-300 line-through'
                        : slot === s
                        ? 'border-teal-600 bg-teal-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-navy-400'
                    }`}
                  >
                    {s}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mq-label">Visit Reason</label>
            <input
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g., Follow-up consultation"
              className="mq-input"
            />
          </div>

          <button type="submit" className="mq-btn-primary w-full py-3">
            <CalendarPlus className="h-4 w-4" /> Confirm Booking & Generate Token
          </button>
        </form>

        <div className="lg:col-span-5">
          {issuedToken ? (
            <div className="space-y-3">
              <p className="flex items-center gap-2 text-sm font-bold text-navy-900">
                <Ticket className="h-4 w-4 text-teal-600" /> Ready for Patient
              </p>
              <TokenCard appointment={issuedToken} />
            </div>
          ) : (
            <div className="mq-card p-8 text-center text-sm text-slate-500">
              Complete the booking form to generate and preview the digital queue token.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
