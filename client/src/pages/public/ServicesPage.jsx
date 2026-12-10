import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Clock, MapPin, Users } from 'lucide-react';
import { useHospital } from '../../context/HospitalContext';
import Badge from '../../components/ui/Badge';
import { EmptyState, ErrorState, LoadingSkeleton } from '../../components/ui/States';

export default function ServicesPage() {
  const { departments, loading, error, syncFromBackend } = useHospital();

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Services & Departments</p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
            Specialized Clinics & Live Queue Overview
          </h1>
          <p className="mt-3 text-slate-600">
            Explore our outpatient departments, diagnostic capabilities, and real-time waiting estimates.
          </p>
        </div>
        <Link to="/login" className="mq-btn-primary">
          Book Appointment <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {loading && departments.length === 0 ? (
        <LoadingSkeleton rows={4} />
      ) : error && departments.length === 0 ? (
        <ErrorState description={error} onRetry={syncFromBackend} />
      ) : departments.length === 0 ? (
        <EmptyState title="No departments configured yet" description="Departments added by hospital admin will appear here." />
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
        {departments.map((dept) => (
          <div key={dept.id} className="mq-card-hover p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-block rounded-lg bg-ice-100 px-2.5 py-1 font-mono text-xs font-bold text-navy-700">
                    {dept.code}
                  </span>
                  <h2 className="mt-3 text-xl font-bold text-navy-900">{dept.name}</h2>
                  <p className="text-xs font-medium text-slate-500">Department Head: {dept.head}</p>
                </div>
                <Badge status={dept.status} dot />
              </div>

              <p className="mt-3 text-sm leading-relaxed text-slate-600">{dept.description}</p>

              <div className="mt-5 grid grid-cols-2 gap-2">
                {dept.services.map((srv) => (
                  <div key={srv} className="flex items-center gap-2 text-xs font-medium text-slate-700">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                    <span>{srv}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs">
              <div className="flex flex-wrap items-center gap-4 text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-navy-500" /> {dept.floor}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-navy-500" /> {dept.doctorsCount} Doctors
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-teal-700">
                  <Clock className="h-3.5 w-3.5" /> ~{dept.avgWaitMins} min wait
                </span>
              </div>
              <Link
                to={`/doctors?dept=${encodeURIComponent(dept.name)}`}
                className="font-semibold text-navy-700 hover:text-teal-600"
              >
                Find Doctors →
              </Link>
            </div>
          </div>
        ))}
        </div>
      )}
    </div>
  );
}
