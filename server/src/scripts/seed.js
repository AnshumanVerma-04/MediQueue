import { connectDatabase, disconnectDatabase } from '../config/db.js';
import User from '../models/User.js';
import Patient from '../models/Patient.js';
import Doctor from '../models/Doctor.js';
import Department from '../models/Department.js';
import Appointment from '../models/Appointment.js';
import Queue from '../models/Queue.js';
import Notification from '../models/Notification.js';
import SystemSettings from '../models/SystemSettings.js';
import Counter from '../models/Counter.js';

const SEED_PASSWORD = process.env.SEED_DEMO_PASSWORD;

if (!SEED_PASSWORD || SEED_PASSWORD.length < 8) {
  console.error('ERROR: Set SEED_DEMO_PASSWORD (min 8 chars) in .env before running npm run seed.');
  process.exit(1);
}

async function seedDatabase() {
  await connectDatabase();

  console.log('Clearing existing demo collections...');
  await Promise.all([
    User.deleteMany({}),
    Patient.deleteMany({}),
    Doctor.deleteMany({}),
    Department.deleteMany({}),
    Appointment.deleteMany({}),
    Queue.deleteMany({}),
    Notification.deleteMany({}),
    SystemSettings.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  await SystemSettings.create({
    key: 'default',
    hospitalName: 'MediQueue Medical Center',
    defaultConsultMins: 15,
    maxWalkInsPerHour: 10,
    autoNotifyQueueThreshold: 2,
    smsRemindersEnabled: true,
    allowSameDayReschedule: true,
    maintenanceMode: false,
  });

  // 1. Departments
  const departments = await Department.insertMany([
    {
      name: 'Cardiology',
      code: 'CRD',
      floor: 'Floor 3',
      wing: 'Wing A',
      description: 'Comprehensive cardiac diagnostics, echocardiography, and preventive heart clinics.',
      services: ['ECG & Holter Monitoring', 'Echocardiography', 'Hypertension Clinic', 'Cardiac Rehab'],
      status: 'Operational',
      avgWaitMinutes: 14,
    },
    {
      name: 'Neurology',
      code: 'NEU',
      floor: 'Floor 4',
      wing: 'Wing B',
      description: 'Specialized neurological evaluations, stroke follow-up, and migraine management.',
      services: ['EEG Diagnostics', 'Stroke Follow-up', 'Movement Disorders', 'Migraine Care'],
      status: 'Operational',
      avgWaitMinutes: 18,
    },
    {
      name: 'Pediatrics',
      code: 'PED',
      floor: 'Floor 1',
      wing: 'Wing C',
      description: 'Outpatient pediatric care, immunizations, and developmental screenings.',
      services: ['Well-Child Visits', 'Immunization Desk', 'Pediatric Pulmonology', 'Adolescent Health'],
      status: 'Operational',
      avgWaitMinutes: 10,
    },
    {
      name: 'Orthopedics',
      code: 'ORT',
      floor: 'Floor 2',
      wing: 'Wing A',
      description: 'Musculoskeletal trauma, sports injury rehabilitation, and joint consultations.',
      services: ['Sports Injury Clinic', 'Joint Replacement', 'Spine Consultation', 'Cast Care'],
      status: 'Operational',
      avgWaitMinutes: 12,
    },
    {
      name: 'Internal Medicine',
      code: 'MED',
      floor: 'Floor 1',
      wing: 'Wing A',
      description: 'Primary adult care, chronic disease management, and same-day triage.',
      services: ['Preventive Health Checks', 'Diabetes Management', 'Same-Day Triage'],
      status: 'High Volume',
      avgWaitMinutes: 15,
    },
  ]);

  const deptMap = Object.fromEntries(departments.map((d) => [d.code, d]));

  // 2. Admin & Receptionist Users
  const adminUser = await User.create({
    name: 'Victor Reyes',
    email: 'admin@mediqueue.org',
    password: SEED_PASSWORD,
    role: 'admin',
    phone: '+1 (555) 100-0001',
  });

  const receptionistUser = await User.create({
    name: 'Rachel Lin',
    email: 'reception@mediqueue.org',
    password: SEED_PASSWORD,
    role: 'receptionist',
    phone: '+1 (555) 100-0002',
  });

  // 3. Doctors
  const doctorSeeds = [
    {
      name: 'Dr. Elena Rostova',
      email: 'doctor@mediqueue.org',
      dept: deptMap.CRD,
      specialty: 'Interventional Cardiologist',
      experienceYears: 14,
      roomNumber: 'Room 304',
      consultationFee: 140,
      avgConsultMinutes: 15,
      bio: 'Board-certified cardiologist specializing in preventive cardiology and non-invasive imaging.',
    },
    {
      name: 'Dr. Marcus Vance',
      email: 'marcus.vance@mediqueue.org',
      dept: deptMap.NEU,
      specialty: 'Clinical Neurologist',
      experienceYears: 11,
      roomNumber: 'Room 412',
      consultationFee: 155,
      avgConsultMinutes: 18,
      bio: 'Focuses on complex headache disorders, epilepsy care, and neurovascular follow-ups.',
    },
    {
      name: 'Dr. Priya Nair',
      email: 'priya.nair@mediqueue.org',
      dept: deptMap.PED,
      specialty: 'Senior Pediatrician',
      experienceYears: 12,
      roomNumber: 'Room 108',
      consultationFee: 110,
      avgConsultMinutes: 12,
      bio: 'Dedicated to pediatric care, immunization schedules, and developmental guidance.',
    },
    {
      name: 'Dr. Kenji Takahashi',
      email: 'kenji.takahashi@mediqueue.org',
      dept: deptMap.ORT,
      specialty: 'Sports & Joint Specialist',
      experienceYears: 16,
      roomNumber: 'Room 205',
      consultationFee: 145,
      avgConsultMinutes: 15,
      bio: 'Specializes in minimally invasive arthroscopy and sports injury rehabilitation.',
    },
    {
      name: 'Dr. David Okafor',
      email: 'david.okafor@mediqueue.org',
      dept: deptMap.MED,
      specialty: 'Attending Physician',
      experienceYears: 15,
      roomNumber: 'Room 102',
      consultationFee: 95,
      avgConsultMinutes: 12,
      bio: 'Comprehensive adult primary care, metabolic disorders, and acute outpatient triage.',
    },
  ];

  const createdDoctors = [];
  for (const ds of doctorSeeds) {
    const u = await User.create({
      name: ds.name,
      email: ds.email,
      password: SEED_PASSWORD,
      role: 'doctor',
      phone: '+1 (555) 200-1000',
    });
    const doc = await Doctor.create({
      user: u._id,
      department: ds.dept._id,
      specialty: ds.specialty,
      experienceYears: ds.experienceYears,
      roomNumber: ds.roomNumber,
      consultationFee: ds.consultationFee,
      avgConsultMinutes: ds.avgConsultMinutes,
      bio: ds.bio,
      availabilityStatus: 'Available',
    });
    await Department.findByIdAndUpdate(ds.dept._id, { headDoctor: doc._id });
    createdDoctors.push(doc);
  }

  // 4. Patients
  const patientSeeds = [
    {
      name: 'Aarav Sharma',
      email: 'patient@mediqueue.org',
      age: 34,
      gender: 'Male',
      bloodGroup: 'O+',
      phone: '+1 (555) 234-8910',
      address: '742 Cedar Ridge Ave, Boston, MA',
      allergies: ['Penicillin'],
    },
    {
      name: 'Claire Bennett',
      email: 'claire.bennett@example.com',
      age: 48,
      gender: 'Female',
      bloodGroup: 'A+',
      phone: '+1 (555) 391-4420',
      address: '118 Beacon St, Boston, MA',
      allergies: [],
    },
    {
      name: 'Mateo Rivera',
      email: 'mateo.rivera@example.com',
      age: 29,
      gender: 'Male',
      bloodGroup: 'B+',
      phone: '+1 (555) 602-7731',
      address: '89 Harbor View Rd, Cambridge, MA',
      allergies: ['Sulfa drugs'],
    },
  ];

  const createdPatients = [];
  for (const ps of patientSeeds) {
    const u = await User.create({
      name: ps.name,
      email: ps.email,
      password: SEED_PASSWORD,
      role: 'patient',
      phone: ps.phone,
    });
    const pat = await Patient.create({
      user: u._id,
      age: ps.age,
      gender: ps.gender,
      bloodGroup: ps.bloodGroup,
      phone: ps.phone,
      address: ps.address,
      allergies: ps.allergies,
    });
    createdPatients.push({ user: u, patient: pat });
  }

  // 5. Today's Sample Appointments & Live Queue
  const today = new Date().toISOString().slice(0, 10);
  const cardioDoc = createdDoctors[0];

  const apt1 = await Appointment.create({
    tokenNumber: 'CRD-101',
    patient: createdPatients[1].patient._id,
    doctor: cardioDoc._id,
    department: deptMap.CRD._id,
    bookedBy: receptionistUser._id,
    date: today,
    timeSlot: '09:30 AM',
    visitType: 'Scheduled',
    reason: 'Hypertension follow-up',
    status: 'In Consultation',
    queuePosition: 0,
    estimatedWaitMinutes: 0,
    checkedInAt: new Date(Date.now() - 20 * 60000),
    startedAt: new Date(Date.now() - 6 * 60000),
  });

  const apt2 = await Appointment.create({
    tokenNumber: 'CRD-102',
    patient: createdPatients[0].patient._id,
    doctor: cardioDoc._id,
    department: deptMap.CRD._id,
    bookedBy: createdPatients[0].user._id,
    date: today,
    timeSlot: '10:30 AM',
    visitType: 'Scheduled',
    reason: 'Routine cardiac checkup & ECG review',
    status: 'Checked-In',
    queuePosition: 1,
    estimatedWaitMinutes: 10,
    checkedInAt: new Date(Date.now() - 10 * 60000),
  });

  const apt3 = await Appointment.create({
    tokenNumber: 'CRD-103',
    patient: createdPatients[2].patient._id,
    doctor: cardioDoc._id,
    department: deptMap.CRD._id,
    bookedBy: createdPatients[2].user._id,
    date: today,
    timeSlot: '11:15 AM',
    visitType: 'Scheduled',
    reason: 'Pre-athletic cardiac clearance',
    status: 'Confirmed',
    queuePosition: 2,
    estimatedWaitMinutes: 25,
  });

  await Queue.insertMany([
    {
      appointment: apt1._id,
      doctor: cardioDoc._id,
      department: deptMap.CRD._id,
      patient: createdPatients[1].patient._id,
      tokenNumber: 'CRD-101',
      queueDate: today,
      position: 0,
      estimatedWaitMinutes: 0,
      status: 'In consultation',
    },
    {
      appointment: apt2._id,
      doctor: cardioDoc._id,
      department: deptMap.CRD._id,
      patient: createdPatients[0].patient._id,
      tokenNumber: 'CRD-102',
      queueDate: today,
      position: 1,
      estimatedWaitMinutes: 10,
      status: 'Checked-in',
    },
    {
      appointment: apt3._id,
      doctor: cardioDoc._id,
      department: deptMap.CRD._id,
      patient: createdPatients[2].patient._id,
      tokenNumber: 'CRD-103',
      queueDate: today,
      position: 2,
      estimatedWaitMinutes: 25,
      status: 'Waiting',
    },
  ]);

  await Counter.create({ key: `TOKEN:CRD:${today}`, seq: 103 });

  await Notification.create({
    recipient: createdPatients[0].user._id,
    title: 'Queue Update · Token CRD-102',
    message: 'You are #1 next in Room 304. Approximate wait: ~10 mins.',
    type: 'queue',
    relatedAppointment: apt2._id,
  });

  console.log('Seed completed successfully.');
  console.log('Demo Accounts (password:', SEED_PASSWORD, '):');
  console.log(' - Patient:      patient@mediqueue.org');
  console.log(' - Doctor:       doctor@mediqueue.org');
  console.log(' - Receptionist: reception@mediqueue.org');
  console.log(' - Admin:        admin@mediqueue.org');

  await disconnectDatabase();
}

seedDatabase().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDatabase();
  process.exit(1);
});
