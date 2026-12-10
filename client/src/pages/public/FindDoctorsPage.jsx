import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, Search, Star } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import { useAuth } from '../../context/AuthContext';
import Badge from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/States';

export default function FindDoctorsPage() {
  const { doctors, departments, loading, error, syncFromBackend } = useHospital();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [deptFilter, setDeptFilter] = useState(searchParams.get('dept') || '');
  const [statusFilter, setStatusFilter] = useState('');

  const filteredDoctors = useMemo(() => {
    return doctors.filter((doc) => {
      const matchesQuery =
        !query.trim() ||
        doc.name.toLowerCase().includes(query.toLowerCase()) ||
        doc.specialty.toLowerCase().includes(query.toLowerCase()) ||
        doc.department.toLowerCase().includes(query.toLowerCase());
      const matchesDept = !deptFilter || doc.department === deptFilter;
      const matchesStatus = !statusFilter || doc.availabilityStatus === statusFilter;
      return matchesQuery && matchesDept && matchesStatus;
    });
  }, [doctors, query, deptFilter, statusFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Specialist Directory</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          Find a Doctor & Check Real-Time Slots
        </h1>
        <p className="mt-2 text-slate-600">
          Filter by specialty, live availability, and consultation room.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="mq-card p-4 grid gap-3 md:grid-cols-12">
        <div className="md:col-span-5 relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by doctor name or specialty..."
            className="mq-input pl-10"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={deptFilter}
            onChange={(e) => setDeptFilter(e.target.value)}
            className="mq-input"
          >
            <option value="">All Departments</option>
            {departments.map((d) => (
              <option key={d.id} value={d.name}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="mq-input"
          >
            <option value="">Any Availability</option>
            <option value="Available">Available Now</option>
            <option value="In Consultation">In Consultation</option>
            <option value="On Break">On Break</option>
          </select>
        </div>
      </div>

      {/* Results */}
      {loading && doctors.length === 0 ? (
        <LoadingSkeleton rows={3} />
      ) : error && doctors.length === 0 ? (
        <ErrorState description={error} onRetry={syncFromBackend} />
      ) : filteredDoctors.length === 0 ? (
        <EmptyState
          title="No matching doctors found"
          description="Try clearing your department filter or searching with another specialty keyword."
          action={
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setDeptFilter('');
                setStatusFilter('');
              }}
              className="mq-btn-secondary"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {filteredDoctors.map((doc) => {
            const openSlots = doc.slots.filter((s) => !doc.bookedSlots.includes(s));
            return (
              <div key={doc.id} className="mq-card-hover p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3.5">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-navy-700 to-teal-600 font-bold text-white">
                        {doc.avatarInitials}
                      </div>
                      <div>
                        <h3 className="text-base font-bold text-navy-900">{doc.name}</h3>
                        <p className="text-xs font-semibold text-teal-700">{doc.department}</p>
                        <p className="text-xs text-slate-500">{doc.specialty}</p>
                      </div>
                    </div>
                    <Badge status={doc.availabilityStatus} dot />
                  </div>

                  <p className="mt-4 text-sm text-slate-600">{doc.bio}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 font-semibold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {doc.rating} ({doc.reviews})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" /> {doc.room}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" /> {doc.avgConsultMins}m/visit
                    </span>
                  </div>

                  {doc.delayMinutes > 0 && (
                    <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs text-amber-800">
                      Current schedule delay: <strong>+{doc.delayMinutes} mins</strong>
                    </div>
                  )}

                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Next Open Slots Today
                    </p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {openSlots.slice(0, 3).map((slot) => (
                        <span
                          key={slot}
                          className="rounded-lg border border-ice-200 bg-ice-50 px-2.5 py-1 text-xs font-semibold text-navy-700"
                        >
                          {slot}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <div>
                    <span className="text-xs text-slate-400">Consultation Fee</span>
                    <p className="text-base font-bold text-navy-900">${doc.fee}</p>
                  </div>
                  <Link
                    to={user?.role === 'patient' ? `/patient/book?doctor=${doc.id}` : '/login'}
                    className="mq-btn-primary text-xs"
                  >
                    <Calendar className="h-3.5 w-3.5" />
                    Book Appointment
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
