import { useState } from 'react';
import toast from 'react-hot-toast';
import { Clock, Mail, MapPin, Phone, Send } from 'lucide-react';

export default function ContactPage() {
  const [submitted, setSubmitted] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', topic: 'Appointment Inquiry', message: '' });

  const handleSubmit = (e) => {
    e.preventDefault();
    toast.success('Inquiry sent to MediQueue Patient Support.');
    setSubmitted(true);
    setForm({ name: '', email: '', topic: 'Appointment Inquiry', message: '' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-12">
      <div className="max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-600">Contact & Campus</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900 sm:text-4xl">
          We’re here to assist your care journey
        </h1>
        <p className="mt-2 text-slate-600">
          Reach our patient coordination desk for scheduling questions, medical records, or accessibility requests.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-4">
          {[
            {
              icon: Phone,
              title: '24/7 Scheduling & Triage Line',
              line1: '+1 (800) 555-0199',
              line2: 'Direct Desk: +1 (617) 555-0140',
            },
            {
              icon: Mail,
              title: 'Patient Care Email',
              line1: 'care@mediqueue.org',
              line2: 'records@mediqueue.org',
            },
            {
              icon: MapPin,
              title: 'Hospital Campus',
              line1: '450 Longwood Medical Plaza',
              line2: 'Boston, MA 02115 · Gate B Parking',
            },
            {
              icon: Clock,
              title: 'Outpatient Clinic Hours',
              line1: 'Mon – Fri: 7:30 AM – 8:00 PM',
              line2: 'Saturday: 8:00 AM – 4:00 PM',
            },
          ].map((item) => (
            <div key={item.title} className="mq-card p-5 flex items-start gap-4">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ice-100 text-navy-700">
                <item.icon className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-navy-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-700">{item.line1}</p>
                <p className="text-xs text-slate-500">{item.line2}</p>
              </div>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 mq-card p-8 space-y-4">
          <h2 className="text-xl font-bold text-navy-900">Send a Message</h2>
          {submitted && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              Thank you! Our front-desk team typically responds within 30 minutes during clinic hours.
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mq-label">Your Name</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Full name"
                className="mq-input"
                required
              />
            </div>
            <div>
              <label className="mq-label">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="mq-input"
                required
              />
            </div>
          </div>
          <div>
            <label className="mq-label">Topic</label>
            <select
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              className="mq-input"
            >
              <option>Appointment Inquiry</option>
              <option>Queue & Token Support</option>
              <option>Medical Records</option>
              <option>Billing & Insurance</option>
            </select>
          </div>
          <div>
            <label className="mq-label">Message</label>
            <textarea
              rows={4}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="How can our care coordinators help?"
              className="mq-input"
              required
            />
          </div>
          <button type="submit" className="mq-btn-primary">
            <Send className="h-4 w-4" /> Send Message
          </button>
        </form>
      </div>
    </div>
  );
}
