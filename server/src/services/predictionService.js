import Appointment from '../models/Appointment.js';
import env from '../config/env.js';

function getTimeOfDayMultiplier(dateObj = new Date()) {
  const hour = dateObj.getHours();
  if (hour >= 9 && hour <= 12) return { factor: 1.15, period: 'Morning Peak' };
  if (hour >= 14 && hour <= 16) return { factor: 1.08, period: 'Afternoon Clinic' };
  return { factor: 0.96, period: 'Standard Flow' };
}

function formatWindowClock(offsetMinutes) {
  const target = new Date(Date.now() + offsetMinutes * 60000);
  return target.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Computes empirical historical stats from completed consultations for a doctor/department.
 */
async function getHistoricalDurationStats(doctorId, departmentId) {
  const completed = await Appointment.find({
    doctor: doctorId,
    status: 'Completed',
    startedAt: { $exists: true },
    completedAt: { $exists: true },
  })
    .select('startedAt completedAt')
    .sort({ completedAt: -1 })
    .limit(40);

  const durations = completed
    .map((a) => (new Date(a.completedAt).getTime() - new Date(a.startedAt).getTime()) / 60000)
    .filter((mins) => mins >= 3 && mins <= 120);

  if (durations.length === 0) {
    const deptCompleted = await Appointment.countDocuments({
      department: departmentId,
      status: 'Completed',
    });
    return {
      sampleSize: 0,
      deptSampleSize: deptCompleted,
      historicalMean: null,
      stdDev: null,
    };
  }

  const mean = durations.reduce((acc, v) => acc + v, 0) / durations.length;
  const variance =
    durations.reduce((acc, v) => acc + (v - mean) ** 2, 0) / durations.length;

  return {
    sampleSize: durations.length,
    deptSampleSize: durations.length,
    historicalMean: Math.round(mean * 10) / 10,
    stdDev: Math.round(Math.sqrt(variance) * 10) / 10,
  };
}

/**
 * AI-Ready Waiting Time Prediction Service.
 * Adapter design: routes to an external Python ML service when ML_PREDICTION_URL is set,
 * otherwise runs the weighted statistical prediction model inside Node.js.
 */
export async function predictWaitingTime({
  doctor,
  department,
  patientsAheadCount,
  remainingCurrentConsultMinutes = 0,
  breakBufferMinutes = 0,
}) {
  const stats = await getHistoricalDurationStats(doctor._id, department?._id || doctor.department);
  const { factor: timeFactor, period } = getTimeOfDayMultiplier();

  const doctorAvg = doctor.avgConsultMinutes || 15;
  const deptAvg = department?.avgWaitMinutes || 15;
  const historicalAvg = stats.historicalMean ?? doctorAvg;

  // Optional external Python ML microservice hook (never blocks if unset or unavailable)
  if (env.mlPredictionUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);
      const response = await fetch(`${env.mlPredictionUrl.replace(/\/$/, '')}/predict-wait`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          doctorId: doctor._id.toString(),
          departmentCode: department?.code || 'GEN',
          patientsAhead: patientsAheadCount,
          doctorAvg,
          historicalAvg,
          deptAvg,
          delayMinutes: doctor.delayMinutes || 0,
          breakBufferMinutes,
          hourOfDay: new Date().getHours(),
        }),
      });
      clearTimeout(timer);
      if (response.ok) {
        const mlData = await response.json();
        if (typeof mlData.predictedMinutes === 'number') {
          return {
            ...mlData,
            engine: 'external-ml',
          };
        }
      }
    } catch {
      // Fall back gracefully to weighted Node.js statistical model
    }
  }

  // Weighted statistical duration blend:
  // 50% doctor historical duration, 35% doctor baseline avg, 15% department baseline
  const weightedPerPatient =
    historicalAvg * 0.5 + doctorAvg * 0.35 + deptAvg * 0.15;

  const queueWaitComponent = patientsAheadCount * weightedPerPatient * timeFactor;
  const rawPredicted =
    remainingCurrentConsultMinutes +
    queueWaitComponent +
    (doctor.delayMinutes || 0) +
    breakBufferMinutes;

  const predictedMinutes = Math.max(1, Math.round(rawPredicted));

  // Only report measured uncertainty spread when sufficient completed historical data exists
  const hasSufficientData = stats.sampleSize >= 5;
  const spread = hasSufficientData
    ? Math.max(3, Math.round((stats.stdDev || 4) * Math.sqrt(Math.max(1, patientsAheadCount))))
    : Math.max(5, Math.round(predictedMinutes * 0.25));

  const earliestMinutes = Math.max(1, predictedMinutes - Math.floor(spread / 2));
  const latestMinutes = predictedMinutes + Math.ceil(spread / 2);

  return {
    engine: 'weighted-statistical-v1',
    predictedMinutes,
    expectedWindow: {
      earliestMinutes,
      latestMinutes,
      expectedStartTime: formatWindowClock(earliestMinutes),
      expectedEndTime: formatWindowClock(latestMinutes),
    },
    uncertainty: hasSufficientData
      ? {
          hasSufficientData: true,
          sampleSize: stats.sampleSize,
          marginMinutes: spread,
          note: `Based on ${stats.sampleSize} measured consultations (±${spread} mins spread).`,
        }
      : {
          hasSufficientData: false,
          sampleSize: stats.sampleSize,
          marginMinutes: null,
          note: 'Approximate estimate; collecting more completed consultations for uncertainty bounds.',
        },
    factors: {
      patientsAhead: patientsAheadCount,
      historicalAvgMinutes: stats.historicalMean,
      doctorAvgMinutes: doctorAvg,
      departmentAvgMinutes: deptAvg,
      timeOfDayPeriod: period,
      timeOfDayFactor: timeFactor,
      delayMinutes: doctor.delayMinutes || 0,
      breakBufferMinutes,
    },
  };
}
