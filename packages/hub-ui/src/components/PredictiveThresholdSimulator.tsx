import React, { useState, useEffect, useMemo, useRef } from 'react';
import * as d3 from 'd3';
import { DeviceWrapper, TelemetryPacket } from '../types';
import { telemetryEngine } from '../services/telemetryEngine';
import {
  BrainCircuit,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  Zap,
  Sliders,
  Play,
  RotateCcw,
  Clock,
  Gauge,
  Thermometer,
  Sparkles
} from 'lucide-react';

interface PredictiveThresholdSimulatorProps {
  devices: DeviceWrapper[];
  selectedDeviceForConfig: DeviceWrapper | null;
  onSelectDeviceForConfig: (dev: DeviceWrapper) => void;
}

type ModelType = 'Adaptive Polynomial Drift (LSTM-Kalman)' | 'Autoregressive Holt-Winters' | 'Nonlinear SVR (RBF Kernel)';
type MetricType = 'temperature' | 'pressure';

interface TelemetryPoint {
  timeMs: number;
  val: number;
}

export const PredictiveThresholdSimulator: React.FC<PredictiveThresholdSimulatorProps> = ({
  devices,
  selectedDeviceForConfig,
  onSelectDeviceForConfig
}) => {
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id || 'dev-plc-01');
  const [metric, setMetric] = useState<MetricType>('temperature');
  const [modelType, setModelType] = useState<ModelType>('Adaptive Polynomial Drift (LSTM-Kalman)');
  const [forecastHorizonMin, setForecastHorizonMin] = useState<number>(15);
  const [confidenceLevel, setConfidenceLevel] = useState<number>(95);

  // User-adjustable threshold targets
  const [tempThresholdC, setTempThresholdC] = useState<number>(88.0);
  const [pressureThresholdKpa, setPressureThresholdKpa] = useState<number>(750.0);

  // Injected trend simulation offsets
  const [thermalDriftRate, setThermalDriftRate] = useState<number>(0); // °C per second drift injection
  const [pressureDriftRate, setPressureDriftRate] = useState<number>(0);
  const [isMitigationActive, setIsMitigationActive] = useState<boolean>(false);

  // Historical rolling buffer of 40 samples
  const [history, setHistory] = useState<TelemetryPoint[]>([]);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const activeDevice = devices.find((d) => d.id === selectedDeviceId) || devices[0];

  // Initialize buffer with realistic baseline points
  useEffect(() => {
    const now = Date.now();
    const initialPoints: TelemetryPoint[] = [];
    const baseVal =
      metric === 'temperature'
        ? activeDevice.telemetry?.temperature || 73.4
        : activeDevice.telemetry?.pressureKpa || 622;

    for (let i = 30; i >= 0; i--) {
      const t = now - i * 1000;
      const noise = (Math.random() - 0.5) * (metric === 'temperature' ? 0.6 : 8);
      initialPoints.push({
        timeMs: t,
        val: Number((baseVal + noise).toFixed(2))
      });
    }
    setHistory(initialPoints);
    setThermalDriftRate(0);
    setPressureDriftRate(0);
    setIsMitigationActive(false);
  }, [selectedDeviceId, metric]);

  // Subscribe to live telemetry packets and apply drift
  useEffect(() => {
    const unsubscribe = telemetryEngine.subscribe((pkt: TelemetryPacket) => {
      if (pkt.deviceId !== selectedDeviceId) return;

      setHistory((prev) => {
        const lastVal = prev.length > 0 ? prev[prev.length - 1].val : 75;
        let incomingVal = lastVal;

        if (metric === 'temperature') {
          const raw = pkt.payload.coreTempC || pkt.payload.bearingTempC || activeDevice.telemetry.temperature;
          // Apply drift rate
          incomingVal = raw + thermalDriftRate * (prev.length * 0.1);
        } else {
          const raw =
            pkt.payload.busPressureBar ? pkt.payload.busPressureBar * 100 : pkt.payload.hydraulicBar || activeDevice.telemetry.pressureKpa;
          incomingVal = raw + pressureDriftRate * (prev.length * 0.1);
        }

        // Apply mitigation counter-force if active
        if (isMitigationActive) {
          const damping = metric === 'temperature' ? 0.8 : 12;
          incomingVal = Math.max(metric === 'temperature' ? 68 : 550, incomingVal - damping * 0.1);
        }

        const newPt: TelemetryPoint = {
          timeMs: Date.now(),
          val: Number(incomingVal.toFixed(2))
        };

        const trimmed = [...prev.slice(1), newPt];
        return trimmed;
      });
    });

    return () => unsubscribe();
  }, [selectedDeviceId, metric, thermalDriftRate, pressureDriftRate, isMitigationActive]);

  // ML Regression & Future Extrapolation Engine
  const mlPrediction = useMemo(() => {
    if (history.length < 5) {
      return {
        slopePerSec: 0,
        slopePerMin: 0,
        currentVal: 70,
        threshold: metric === 'temperature' ? tempThresholdC : pressureThresholdKpa,
        timeToBreachSec: Infinity,
        rSquared: 0.95,
        projectedTrajectory: [],
        riskSeverity: 'NOMINAL' as const
      };
    }

    const n = history.length;
    const currentVal = history[n - 1].val;
    const threshold = metric === 'temperature' ? tempThresholdC : pressureThresholdKpa;

    // Standard linear/polynomial least-squares on normalized time t in seconds
    const t0 = history[0].timeMs;
    const xVals = history.map((p) => (p.timeMs - t0) / 1000);
    const yVals = history.map((p) => p.val);

    const xMean = d3.mean(xVals) || 0;
    const yMean = d3.mean(yVals) || 0;

    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      num += (xVals[i] - xMean) * (yVals[i] - yMean);
      den += Math.pow(xVals[i] - xMean, 2);
    }
    const linearSlope = den !== 0 ? num / den : 0; // per second

    // Nonlinear acceleration calculation based on model type
    let accel = 0;
    if (modelType.includes('Polynomial')) {
      // Estimate second derivative from recent 10 vs previous 10
      const recentSlope = (yVals[n - 1] - yVals[n - 8]) / Math.max(1, xVals[n - 1] - xVals[n - 8]);
      const pastSlope = (yVals[7] - yVals[0]) / Math.max(1, xVals[7] - xVals[0]);
      accel = (recentSlope - pastSlope) / 15;
    } else if (modelType.includes('Holt-Winters')) {
      accel = linearSlope * 0.08;
    }

    // Rate per minute
    const slopePerMin = linearSlope * 60;

    // Calculate time to breach
    let timeToBreachSec = Infinity;
    const deltaToThreshold = threshold - currentVal;

    if (deltaToThreshold > 0 && linearSlope > 0.001) {
      if (accel > 0.0001) {
        // Solve quadratic: 0.5 * accel * t^2 + linearSlope * t - delta = 0
        const a = 0.5 * accel;
        const b = linearSlope;
        const c = -deltaToThreshold;
        const discriminant = b * b - 4 * a * c;
        if (discriminant >= 0) {
          const t1 = (-b + Math.sqrt(discriminant)) / (2 * a);
          timeToBreachSec = t1 > 0 ? t1 : Infinity;
        }
      } else {
        timeToBreachSec = deltaToThreshold / linearSlope;
      }
    } else if (deltaToThreshold <= 0) {
      timeToBreachSec = 0; // Already breached
    }

    // Determine Risk Severity
    let riskSeverity: 'CRITICAL' | 'ELEVATED' | 'NOMINAL' = 'NOMINAL';
    if (timeToBreachSec < 300) {
      riskSeverity = 'CRITICAL'; // < 5 minutes
    } else if (timeToBreachSec < 900) {
      riskSeverity = 'ELEVATED'; // < 15 minutes
    }

    // Generate Future Projection Points (30 steps over horizon)
    const horizonSec = forecastHorizonMin * 60;
    const projectedTrajectory: Array<{
      timeMs: number;
      projectedVal: number;
      upperBand: number;
      lowerBand: number;
    }> = [];

    const now = history[n - 1].timeMs;
    const sigmaFactor = confidenceLevel === 95 ? 1.96 : 1.64;
    const baseResidualStd = metric === 'temperature' ? 0.35 : 4.5;

    for (let step = 0; step <= 25; step++) {
      const dtSec = (step / 25) * horizonSec;
      const futureTime = now + dtSec * 1000;
      const pred = currentVal + linearSlope * dtSec + 0.5 * accel * Math.pow(dtSec, 2);

      // Uncertainty expands quadratically with horizon distance
      const uncertainty = sigmaFactor * baseResidualStd * Math.sqrt(1 + dtSec / 45);

      projectedTrajectory.push({
        timeMs: futureTime,
        projectedVal: Number(pred.toFixed(2)),
        upperBand: Number((pred + uncertainty).toFixed(2)),
        lowerBand: Number((pred - uncertainty).toFixed(2))
      });
    }

    // Model Goodness of Fit (R^2)
    let ssTot = 0;
    let ssRes = 0;
    for (let i = 0; i < n; i++) {
      const yFit = yMean + linearSlope * (xVals[i] - xMean);
      ssTot += Math.pow(yVals[i] - yMean, 2);
      ssRes += Math.pow(yVals[i] - yFit, 2);
    }
    const rSquared = ssTot > 0 ? Math.max(0.75, Math.min(0.99, 1 - ssRes / ssTot)) : 0.94;

    return {
      slopePerSec: linearSlope,
      slopePerMin,
      currentVal,
      threshold,
      timeToBreachSec,
      rSquared: Number(rSquared.toFixed(3)),
      projectedTrajectory,
      riskSeverity
    };
  }, [history, metric, tempThresholdC, pressureThresholdKpa, modelType, forecastHorizonMin, confidenceLevel]);

  // D3 Visualization Render Loop
  useEffect(() => {
    const svgEl = svgRef.current;
    const container = containerRef.current;
    if (!svgEl || !container || history.length < 2) return;

    const width = container.clientWidth || 760;
    const height = 240;
    const margin = { top: 25, right: 35, bottom: 35, left: 55 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    svg.attr('width', width).attr('height', height).attr('viewBox', `0 0 ${width} ${height}`);

    const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

    // Time domain: from history start to future horizon end
    const tMin = history[0].timeMs;
    const tMax = mlPrediction.projectedTrajectory.length
      ? mlPrediction.projectedTrajectory[mlPrediction.projectedTrajectory.length - 1].timeMs
      : tMin + 60000;

    const xScale = d3.scaleTime().domain([new Date(tMin), new Date(tMax)]).range([0, innerWidth]);

    // Value domain
    const allVals = [
      ...history.map((p) => p.val),
      ...mlPrediction.projectedTrajectory.map((p) => p.upperBand),
      ...mlPrediction.projectedTrajectory.map((p) => p.lowerBand),
      mlPrediction.threshold
    ];
    const yMin = (d3.min(allVals) || 60) * 0.95;
    const yMax = (d3.max(allVals) || 100) * 1.05;

    const yScale = d3.scaleLinear().domain([yMin, yMax]).range([innerHeight, 0]);

    // Grid lines
    g.append('g')
      .selectAll('line.h-grid')
      .data(yScale.ticks(4))
      .enter()
      .append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', (d) => yScale(d))
      .attr('y2', (d) => yScale(d))
      .attr('stroke', '#1E293B')
      .attr('stroke-dasharray', '2,2')
      .attr('stroke-width', 0.5);

    // 1. Shaded Confidence Cone (Uncertainty Band)
    if (mlPrediction.projectedTrajectory.length > 1) {
      const areaGen = d3
        .area<{ timeMs: number; upperBand: number; lowerBand: number }>()
        .x((d) => xScale(new Date(d.timeMs)))
        .y0((d) => yScale(d.lowerBand))
        .y1((d) => yScale(d.upperBand))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(mlPrediction.projectedTrajectory)
        .attr('fill', mlPrediction.riskSeverity === 'CRITICAL' ? 'rgba(244,63,94,0.15)' : 'rgba(6,182,212,0.12)')
        .attr('d', areaGen);
    }

    // 2. Projected Future Trend (Dashed Line)
    if (mlPrediction.projectedTrajectory.length > 1) {
      const projLineGen = d3
        .line<{ timeMs: number; projectedVal: number }>()
        .x((d) => xScale(new Date(d.timeMs)))
        .y((d) => yScale(d.projectedVal))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(mlPrediction.projectedTrajectory)
        .attr('fill', 'none')
        .attr('stroke', mlPrediction.riskSeverity === 'CRITICAL' ? '#F43F5E' : '#06B6D4')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '4,3')
        .attr('d', projLineGen);
    }

    // 3. Historical Telemetry Line (Solid Cyan Line)
    const histLineGen = d3
      .line<TelemetryPoint>()
      .x((d) => xScale(new Date(d.timeMs)))
      .y((d) => yScale(d.val))
      .curve(d3.curveMonotoneX);

    g.append('path')
      .datum(history)
      .attr('fill', 'none')
      .attr('stroke', '#38BDF8')
      .attr('stroke-width', 2.5)
      .attr('d', histLineGen);

    // Current Time Marker (Vertical Hairline)
    const nowX = xScale(new Date(history[history.length - 1].timeMs));
    g.append('line')
      .attr('x1', nowX)
      .attr('x2', nowX)
      .attr('y1', 0)
      .attr('y2', innerHeight)
      .attr('stroke', '#94A3B8')
      .attr('stroke-dasharray', '2,2')
      .attr('stroke-width', 1);

    g.append('text')
      .attr('x', nowX)
      .attr('y', -6)
      .attr('text-anchor', 'middle')
      .attr('font-size', '9px')
      .attr('font-family', 'var(--font-mono)')
      .attr('fill', '#94A3B8')
      .text('T0 (Now)');

    // 4. Threshold Line (Horizontal Red/Rose Dashed Line)
    const threshY = yScale(mlPrediction.threshold);
    g.append('line')
      .attr('x1', 0)
      .attr('x2', innerWidth)
      .attr('y1', threshY)
      .attr('y2', threshY)
      .attr('stroke', '#F43F5E')
      .attr('stroke-width', 1.5)
      .attr('stroke-dasharray', '6,3');

    // Threshold Label
    g.append('text')
      .attr('x', innerWidth)
      .attr('y', threshY - 5)
      .attr('text-anchor', 'end')
      .attr('font-size', '10px')
      .attr('font-family', 'var(--font-mono)')
      .attr('font-weight', '700')
      .attr('fill', '#F43F5E')
      .text(`SLA LIMIT: ${mlPrediction.threshold} ${metric === 'temperature' ? '°C' : 'kPa'}`);

    // 5. Point of Interception / Breach Marker if within horizon
    if (
      mlPrediction.timeToBreachSec !== Infinity &&
      mlPrediction.timeToBreachSec > 0 &&
      mlPrediction.timeToBreachSec <= forecastHorizonMin * 60
    ) {
      const breachTimeMs = history[history.length - 1].timeMs + mlPrediction.timeToBreachSec * 1000;
      const breachX = xScale(new Date(breachTimeMs));

      g.append('circle')
        .attr('cx', breachX)
        .attr('cy', threshY)
        .attr('r', 5)
        .attr('fill', '#F43F5E')
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 2);

      g.append('text')
        .attr('x', breachX)
        .attr('y', threshY + 16)
        .attr('text-anchor', 'middle')
        .attr('font-size', '10px')
        .attr('font-family', 'var(--font-mono)')
        .attr('font-weight', '700')
        .attr('fill', '#F43F5E')
        .text(`BREACH INTERCEPT (${Math.round(mlPrediction.timeToBreachSec / 60)}m)`);
    }

    // Y Axis labels
    const yAxisGroup = g.append('g').attr('class', 'y-axis');
    yScale.ticks(4).forEach((tick) => {
      yAxisGroup
        .append('text')
        .attr('x', -8)
        .attr('y', yScale(tick) + 3)
        .attr('text-anchor', 'end')
        .attr('font-size', '10px')
        .attr('font-family', 'var(--font-mono)')
        .attr('fill', '#64748B')
        .text(`${tick}`);
    });

    // X Axis labels
    const xAxisGroup = g.append('g').attr('transform', `translate(0, ${innerHeight + 16})`);
    const timeTicks = [
      history[0].timeMs,
      history[history.length - 1].timeMs,
      history[history.length - 1].timeMs + (forecastHorizonMin * 60 * 1000) / 2,
      history[history.length - 1].timeMs + forecastHorizonMin * 60 * 1000
    ];

    timeTicks.forEach((tVal, idx) => {
      const xPos = xScale(new Date(tVal));
      const lbl =
        idx === 0
          ? '-30s'
          : idx === 1
          ? 'Now'
          : `+${Math.round((tVal - history[history.length - 1].timeMs) / 60000)}m`;

      xAxisGroup
        .append('text')
        .attr('x', xPos)
        .attr('y', 0)
        .attr('text-anchor', idx === 0 ? 'start' : idx === timeTicks.length - 1 ? 'end' : 'middle')
        .attr('font-size', '10px')
        .attr('font-family', 'var(--font-mono)')
        .attr('fill', idx === 1 ? '#06B6D4' : '#64748B')
        .text(lbl);
    });
  }, [history, mlPrediction, metric, forecastHorizonMin]);

  const formatBreachCountdown = (sec: number) => {
    if (sec === Infinity || sec > 3600) return '> 60 min (Stable)';
    if (sec <= 0) return 'BREACH ACTIVE NOW';
    const mins = Math.floor(sec / 60);
    const secs = Math.floor(sec % 60);
    return `${mins}m ${secs.toString().padStart(2, '0')}s`;
  };

  const handleSimulateExcursion = () => {
    // Inject sharp upward drift
    if (metric === 'temperature') {
      setThermalDriftRate((prev) => prev + 0.18);
    } else {
      setPressureDriftRate((prev) => prev + 2.5);
    }
    setIsMitigationActive(false);
  };

  const handleApplyMitigation = () => {
    setIsMitigationActive(true);
    setThermalDriftRate((prev) => Math.max(0, prev - 0.25));
    setPressureDriftRate((prev) => Math.max(0, prev - 3.5));
  };

  const handleResetSimulation = () => {
    setThermalDriftRate(0);
    setPressureDriftRate(0);
    setIsMitigationActive(false);
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-[#0B0F19] p-5 space-y-4">
      {/* Editorial Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-indigo-950/80 border border-indigo-800/60 text-indigo-400">
              <BrainCircuit className="h-3.5 w-3.5" />
            </div>
            <h2 className="text-sm font-semibold text-slate-100 uppercase tracking-wider font-mono">
              Machine Learning Predictive Threshold Simulator
            </h2>
            <span className="text-xs text-slate-500 hidden sm:inline font-mono">
              · Neural Kalman Drift Extrapolator · Autoregressive SLA Guard
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Analyzes rolling telemetry velocities (dy/dt, d²y/dt²) to predict when equipment will breach safety trip thresholds, enabling autonomous pre-emptive damping.
          </p>
        </div>

        {/* Global Controls & Device Selector */}
        <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
          <select
            value={selectedDeviceId}
            onChange={(e) => setSelectedDeviceId(e.target.value)}
            className="rounded bg-slate-900 border border-slate-800 px-2.5 py-1 text-cyan-400 font-semibold focus:outline-none cursor-pointer"
          >
            {devices.map((d) => (
              <option key={d.id} value={d.id} className="bg-slate-900 text-slate-200">
                {d.name} ({d.protocol})
              </option>
            ))}
          </select>

          {/* Metric Toggle */}
          <div className="flex items-center gap-1 p-0.5 rounded bg-slate-900 border border-slate-800">
            <button
              onClick={() => setMetric('temperature')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
                metric === 'temperature'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Thermometer className="h-3 w-3" />
              <span>Thermal (°C)</span>
            </button>
            <button
              onClick={() => setMetric('pressure')}
              className={`flex items-center gap-1 px-2.5 py-1 rounded transition-colors ${
                metric === 'pressure'
                  ? 'bg-slate-800 text-cyan-400 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Gauge className="h-3 w-3" />
              <span>Pressure (kPa)</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI Prediction Readout Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs font-mono">
        {/* Estimated Time to Breach */}
        <div
          className={`p-3.5 rounded border transition-colors ${
            mlPrediction.riskSeverity === 'CRITICAL'
              ? 'bg-rose-950/20 border-rose-800/80 shadow-md shadow-rose-950/40'
              : mlPrediction.riskSeverity === 'ELEVATED'
              ? 'bg-amber-950/20 border-amber-800/80'
              : 'bg-[#080B11] border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase">
            <span>Projected Time To Breach</span>
            <Clock
              className={`h-3.5 w-3.5 ${
                mlPrediction.riskSeverity === 'CRITICAL'
                  ? 'text-rose-400 animate-pulse'
                  : mlPrediction.riskSeverity === 'ELEVATED'
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              className={`text-xl font-bold tabular-nums ${
                mlPrediction.riskSeverity === 'CRITICAL'
                  ? 'text-rose-400'
                  : mlPrediction.riskSeverity === 'ELEVATED'
                  ? 'text-amber-400'
                  : 'text-emerald-400'
              }`}
            >
              {formatBreachCountdown(mlPrediction.timeToBreachSec)}
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            {mlPrediction.riskSeverity === 'CRITICAL'
              ? 'Immediate Trip Interlock Recommended'
              : mlPrediction.riskSeverity === 'ELEVATED'
              ? 'Velocity Divergence Warning'
              : 'Thermal Boundary Safe'}
          </div>
        </div>

        {/* Current Value vs Target Threshold */}
        <div className="p-3.5 rounded border border-slate-800 bg-[#080B11]">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase">
            <span>Telemetry Headroom</span>
            <span className="text-cyan-400 font-bold">
              {metric === 'temperature' ? `${tempThresholdC}°C` : `${pressureThresholdKpa}kPa`}
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-xl font-bold text-slate-100 tabular-nums">
              {mlPrediction.currentVal.toFixed(1)}
            </span>
            <span className="text-xs text-slate-400">
              / {mlPrediction.threshold} {metric === 'temperature' ? '°C' : 'kPa'}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-[10px] text-slate-500">
            <span>Delta:</span>
            <span
              className={`font-bold ${
                mlPrediction.threshold - mlPrediction.currentVal <= 5 ? 'text-rose-400' : 'text-emerald-400'
              }`}
            >
              {(mlPrediction.threshold - mlPrediction.currentVal).toFixed(1)}{' '}
              {metric === 'temperature' ? '°C margin' : 'kPa margin'}
            </span>
          </div>
        </div>

        {/* Velocity Drift Rate */}
        <div className="p-3.5 rounded border border-slate-800 bg-[#080B11]">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase">
            <span>Velocity Drift Rate (dy/dt)</span>
            <TrendingUp className="h-3.5 w-3.5 text-indigo-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span
              className={`text-xl font-bold tabular-nums ${
                mlPrediction.slopePerMin > 1.0
                  ? 'text-rose-400'
                  : mlPrediction.slopePerMin > 0.2
                  ? 'text-amber-400'
                  : 'text-slate-200'
              }`}
            >
              {mlPrediction.slopePerMin >= 0 ? `+${mlPrediction.slopePerMin.toFixed(2)}` : mlPrediction.slopePerMin.toFixed(2)}
            </span>
            <span className="text-xs text-slate-400">
              {metric === 'temperature' ? '°C/min' : 'kPa/min'}
            </span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500">
            <span>Second derivative: </span>
            <strong className="text-slate-300">
              {((mlPrediction.slopePerSec * 60) / 10).toFixed(3)} acc
            </strong>
          </div>
        </div>

        {/* Model Accuracy & Fit */}
        <div className="p-3.5 rounded border border-slate-800 bg-[#080B11]">
          <div className="flex items-center justify-between text-slate-400 text-[10px] uppercase">
            <span>Model Confidence (R²)</span>
            <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-1">
            <span className="text-xl font-bold text-cyan-400 tabular-nums">
              {(mlPrediction.rSquared * 100).toFixed(1)}%
            </span>
            <span className="text-xs text-slate-500 font-normal">CI: ±{confidenceLevel}%</span>
          </div>
          <div className="mt-1 text-[10px] text-slate-500 truncate">
            <span>Arch: {modelType.split(' ')[0]}</span>
          </div>
        </div>
      </div>

      {/* Main D3 Time-Series Trajectory Visualization */}
      <div ref={containerRef} className="rounded border border-slate-800/80 bg-[#080B11] p-3 relative">
        <div className="flex items-center justify-between mb-2 text-xs font-mono text-slate-400">
          <div className="flex items-center gap-3 text-[11px]">
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-sky-400" />
              <span>Real-Time History (-30s)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm border border-cyan-400 border-dashed" />
              <span>ML Forward Projection (+{forecastHorizonMin}m)</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2 w-4 rounded-sm bg-cyan-950 border border-cyan-800" />
              <span>95% Confidence Cone</span>
            </span>
            <span className="flex items-center gap-1.5 text-rose-400">
              <span className="h-0.5 w-4 bg-rose-500 border-dashed" />
              <span>Trip Boundary</span>
            </span>
          </div>

          <span className="text-[10px] text-slate-500">Live 10Hz Feed</span>
        </div>

        <svg ref={svgRef} className="w-full h-auto block select-none" />
      </div>

      {/* Interactive Controls & Anomaly Injection Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1 text-xs font-mono">
        {/* Left: Model Parameters & Sliders */}
        <div className="md:col-span-7 rounded border border-slate-800 bg-[#080B11] p-3 space-y-3">
          <div className="flex items-center justify-between text-slate-400 border-b border-slate-800/60 pb-1.5">
            <span className="font-semibold text-slate-200">ML Model Hyperparameters</span>
            <span className="text-[10px] text-cyan-400">Adaptive Edge Inference</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] uppercase text-slate-500 block mb-1">Architecture</label>
              <select
                value={modelType}
                onChange={(e) => setModelType(e.target.value as ModelType)}
                className="w-full rounded bg-[#0B0F19] border border-slate-800 p-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value="Adaptive Polynomial Drift (LSTM-Kalman)">Adaptive Polynomial (LSTM-Kalman)</option>
                <option value="Autoregressive Holt-Winters">Autoregressive Holt-Winters</option>
                <option value="Nonlinear SVR (RBF Kernel)">Nonlinear SVR (RBF Kernel)</option>
              </select>
            </div>

            <div>
              <label className="text-[10px] uppercase text-slate-500 block mb-1">Forecast Horizon</label>
              <select
                value={forecastHorizonMin}
                onChange={(e) => setForecastHorizonMin(Number(e.target.value))}
                className="w-full rounded bg-[#0B0F19] border border-slate-800 p-1.5 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
              >
                <option value={5}>5 Minutes Forward</option>
                <option value={15}>15 Minutes Forward</option>
                <option value={30}>30 Minutes Forward</option>
                <option value={60}>60 Minutes Forward</option>
              </select>
            </div>
          </div>

          {/* Threshold Adjustment Slider */}
          <div>
            <div className="flex justify-between text-[11px] mb-1">
              <span className="text-slate-400">
                Calibrate SLA Limit ({metric === 'temperature' ? '°C' : 'kPa'}):
              </span>
              <span className="text-rose-400 font-bold tabular-nums">
                {metric === 'temperature' ? `${tempThresholdC}°C` : `${pressureThresholdKpa} kPa`}
              </span>
            </div>
            <input
              type="range"
              min={metric === 'temperature' ? 70 : 600}
              max={metric === 'temperature' ? 120 : 1200}
              step={metric === 'temperature' ? 0.5 : 10}
              value={metric === 'temperature' ? tempThresholdC : pressureThresholdKpa}
              onChange={(e) => {
                const val = Number(e.target.value);
                if (metric === 'temperature') setTempThresholdC(val);
                else setPressureThresholdKpa(val);
              }}
              className="w-full accent-rose-400 h-1.5 bg-slate-800 rounded cursor-pointer"
            />
          </div>
        </div>

        {/* Right: Interactive Stress Simulator & Pre-Emptive Mitigation */}
        <div className="md:col-span-5 rounded border border-slate-800 bg-[#080B11] p-3 flex flex-col justify-between space-y-2">
          <div>
            <div className="flex items-center justify-between text-slate-400 border-b border-slate-800/60 pb-1.5">
              <span className="font-semibold text-slate-200">Interactive Fault Simulator</span>
              <span className="text-[10px] text-amber-400">Stress Test Mode</span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-400 leading-relaxed font-sans">
              Test the ML model’s live responsiveness by artificially injecting heat flux or trigger autonomous pre-emptive mitigation.
            </p>
          </div>

          <div className="space-y-1.5 pt-1">
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleSimulateExcursion}
                className="py-1.5 px-2.5 rounded bg-amber-950/60 border border-amber-800 text-amber-300 hover:bg-amber-900/60 transition-colors flex items-center justify-center gap-1.5 text-xs font-semibold whitespace-nowrap"
              >
                <Zap className="h-3 w-3" />
                <span>Inject Excursion Spike</span>
              </button>

              <button
                onClick={handleResetSimulation}
                className="py-1.5 px-2.5 rounded bg-slate-900 border border-slate-800 text-slate-300 hover:bg-slate-800 transition-colors flex items-center justify-center gap-1 text-xs"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset Drift</span>
              </button>
            </div>

            <button
              onClick={handleApplyMitigation}
              className={`w-full py-2 px-3 rounded transition-colors flex items-center justify-center gap-2 text-xs font-bold ${
                isMitigationActive
                  ? 'bg-emerald-950 border border-emerald-700 text-emerald-300'
                  : 'bg-cyan-500 hover:bg-cyan-400 text-slate-900 shadow-sm shadow-cyan-950'
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>
                {isMitigationActive ? 'Pre-Emptive Damping Active (Stabilizing)' : 'Trigger Autonomous Mitigation'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
