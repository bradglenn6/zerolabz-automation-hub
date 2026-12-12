import { DeviceWrapper } from '../types';

export interface DeviceHealthCalculation {
  score: number;
  heartbeatAgeMs: number;
  heartbeatStatus: 'Active' | 'Delayed' | 'Lagging';
  heartbeatColor: 'emerald' | 'amber' | 'rose';
  heartbeatLabel: string;
  latencyScore: number;
  uptimeScore: number;
  uptimePct: number;
  grade: 'Optimal' | 'Stable' | 'Degraded' | 'Critical';
}

/**
 * Calculates a device's Health Score (0-100) from average decision latency,
 * uptime metrics, and heartbeat freshness.
 */
export function calculateDeviceHealth(device: DeviceWrapper, now: number = Date.now()): DeviceHealthCalculation {
  const heartbeatAgeMs = Math.max(0, now - device.lastHeartbeatMs);

  // Heartbeat status & color indicator
  let heartbeatStatus: 'Active' | 'Delayed' | 'Lagging';
  let heartbeatColor: 'emerald' | 'amber' | 'rose';
  let heartbeatLabel: string;

  if (heartbeatAgeMs < 1200) {
    heartbeatStatus = 'Active';
    heartbeatColor = 'emerald';
    heartbeatLabel = heartbeatAgeMs < 100 ? `${heartbeatAgeMs}ms ago` : `${(heartbeatAgeMs / 1000).toFixed(1)}s ago`;
  } else if (heartbeatAgeMs < 4500) {
    heartbeatStatus = 'Delayed';
    heartbeatColor = 'amber';
    heartbeatLabel = `${(heartbeatAgeMs / 1000).toFixed(1)}s ago`;
  } else {
    heartbeatStatus = 'Lagging';
    heartbeatColor = 'rose';
    heartbeatLabel = `${(heartbeatAgeMs / 1000).toFixed(0)}s ago`;
  }

  // Latency Score (0 - 100): Evaluated against sub-ms SLA target (<350 μs)
  const latency = device.meanDecisionLatencyUs;
  let latencyScore = 100;
  if (latency <= 150) {
    latencyScore = 100;
  } else if (latency <= 350) {
    latencyScore = 100 - ((latency - 150) / 200) * 10;
  } else if (latency <= 800) {
    latencyScore = 90 - ((latency - 350) / 450) * 25;
  } else {
    latencyScore = Math.max(30, 65 - ((latency - 800) / 1000) * 35);
  }

  // Uptime Score (0 - 100): Evaluated from baseline uptime metric and current heartbeat
  const baseUptimePct = device.uptimePct ?? 99.9;
  let uptimeScore = Math.max(60, Math.min(100, 80 + (baseUptimePct - 98.0) * 10));

  if (heartbeatAgeMs >= 1200 && heartbeatAgeMs < 4500) {
    uptimeScore = Math.max(50, uptimeScore - 8);
  } else if (heartbeatAgeMs >= 4500) {
    uptimeScore = Math.max(25, uptimeScore - 25);
  }

  if (device.status !== 'online') {
    uptimeScore = Math.min(uptimeScore, 60);
  }

  // Composite Health Score: 50% Latency + 50% Uptime
  const compositeScore = Math.round(0.50 * latencyScore + 0.50 * uptimeScore);
  const score = Math.max(15, Math.min(100, compositeScore));

  let grade: 'Optimal' | 'Stable' | 'Degraded' | 'Critical' = 'Optimal';
  if (score >= 92) grade = 'Optimal';
  else if (score >= 80) grade = 'Stable';
  else if (score >= 65) grade = 'Degraded';
  else grade = 'Critical';

  return {
    score,
    heartbeatAgeMs,
    heartbeatStatus,
    heartbeatColor,
    heartbeatLabel,
    latencyScore: Math.round(latencyScore),
    uptimeScore: Math.round(uptimeScore),
    uptimePct: baseUptimePct,
    grade
  };
}
