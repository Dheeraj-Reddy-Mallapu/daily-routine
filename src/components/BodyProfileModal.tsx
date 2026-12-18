import React, { useMemo, useState } from 'react';
import { Activity, Flame, Scale, Sparkles, X } from 'lucide-react';
import {
  BodyProfile,
  IntensityPreference,
  UnitSystem,
  computeBmiSummary,
} from '../utils/bodyProfile';

interface BodyProfileModalProps {
  profile: BodyProfile;
  onSave: (next: BodyProfile) => void;
  onClose: () => void;
}

const PREF_OPTIONS: {
  id: IntensityPreference;
  label: string;
  desc: string;
}[] = [
  {
    id: 'auto',
    label: 'Auto (BMI-guided)',
    desc: 'Adapts pacing, push-up options & rest using your height and weight.',
  },
  {
    id: 'gentle',
    label: 'Gentle / Joint-Care',
    desc: '30s jog / 2.5m walk, controlled reps, 90s rest.',
  },
  {
    id: 'balanced',
    label: 'Balanced',
    desc: '1m jog / 2m walk, 45s strength sets, 60s rest.',
  },
  {
    id: 'athletic',
    label: 'Athletic',
    desc: '90s jog / 90s walk, 60s strength sets, 45s rest.',
  },
];

export const BodyProfileModal: React.FC<BodyProfileModalProps> = ({
  profile,
  onSave,
  onClose,
}) => {
  const [unit, setUnit] = useState<UnitSystem>(profile.unit);
  const [preference, setPreference] = useState<IntensityPreference>(
    profile.preference,
  );

  // Metric inputs
  const [heightCmInput, setHeightCmInput] = useState<string>(
    profile.heightCm ? String(Math.round(profile.heightCm)) : '',
  );
  const [weightKgInput, setWeightKgInput] = useState<string>(
    profile.weightKg ? String(Math.round(profile.weightKg * 10) / 10) : '',
  );

  // Imperial inputs
  const initTotalInches = profile.heightCm ? profile.heightCm / 2.54 : 0;
  const [feetInput, setFeetInput] = useState<string>(
    initTotalInches ? String(Math.floor(initTotalInches / 12)) : '',
  );
  const [inchesInput, setInchesInput] = useState<string>(
    initTotalInches ? String(Math.round(initTotalInches % 12)) : '',
  );
  const [lbsInput, setLbsInput] = useState<string>(
    profile.weightKg ? String(Math.round(profile.weightKg * 2.20462)) : '',
  );

  const liveProfile: BodyProfile = useMemo(() => {
    let heightCm: number | null = null;
    let weightKg: number | null = null;

    if (unit === 'metric') {
      const h = parseFloat(heightCmInput);
      const w = parseFloat(weightKgInput);
      heightCm = !Number.isNaN(h) && h >= 90 && h <= 250 ? h : null;
      weightKg = !Number.isNaN(w) && w >= 28 && w <= 280 ? w : null;
    } else {
      const ft = parseFloat(feetInput) || 0;
      const inc = parseFloat(inchesInput) || 0;
      const totalIn = ft * 12 + inc;
      const cm = totalIn * 2.54;
      const lbs = parseFloat(lbsInput);
      const kg = lbs / 2.20462;
      heightCm = totalIn > 35 && cm >= 90 && cm <= 250 ? Math.round(cm * 10) / 10 : null;
      weightKg = !Number.isNaN(lbs) && kg >= 28 && kg <= 280 ? Math.round(kg * 10) / 10 : null;
    }

    return { heightCm, weightKg, unit, preference };
  }, [unit, heightCmInput, weightKgInput, feetInput, inchesInput, lbsInput, preference]);

  const bmiSummary = useMemo(() => computeBmiSummary(liveProfile), [liveProfile]);

  const handleUnitSwitch = (nextUnit: UnitSystem) => {
    if (nextUnit === unit) return;
    if (nextUnit === 'imperial') {
      const cm = parseFloat(heightCmInput);
      if (!Number.isNaN(cm) && cm > 0) {
        const tot = cm / 2.54;
        setFeetInput(String(Math.floor(tot / 12)));
        setInchesInput(String(Math.round(tot % 12)));
      }
      const kg = parseFloat(weightKgInput);
      if (!Number.isNaN(kg) && kg > 0) {
        setLbsInput(String(Math.round(kg * 2.20462)));
      }
    } else {
      const tot = (parseFloat(feetInput) || 0) * 12 + (parseFloat(inchesInput) || 0);
      if (tot > 0) {
        setHeightCmInput(String(Math.round(tot * 2.54)));
      }
      const lbs = parseFloat(lbsInput);
      if (!Number.isNaN(lbs) && lbs > 0) {
        setWeightKgInput(String(Math.round((lbs / 2.20462) * 10) / 10));
      }
    }
    setUnit(nextUnit);
  };

  // Position marker on BMI scale [15 .. 38] -> [0% .. 100%]
  const bmiMarkerPct = bmiSummary
    ? Math.max(2, Math.min(98, ((bmiSummary.bmi - 15) / (38 - 15)) * 100))
    : 50;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Body profile and adaptive workout pacing"
    >
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Scale size={20} />
            <div>
              <h3 className="display-title" style={{ fontSize: '26px' }}>
                Body Profile & Pacing
              </h3>
              <span style={{ fontSize: '12px', color: 'var(--ink-muted)' }}>
                Stored privately on your device only
              </span>
            </div>
          </div>
          <button
            type="button"
            className="hud-pill hud-pill--icon"
            onClick={onClose}
            aria-label="Close body profile"
          >
            <X size={17} />
          </button>
        </div>

        {/* Unit Switch */}
        <div className="segmented">
          <button
            type="button"
            className={`segmented__btn ${unit === 'metric' ? 'segmented__btn--active' : ''}`}
            onClick={() => handleUnitSwitch('metric')}
          >
            Metric (cm / kg)
          </button>
          <button
            type="button"
            className={`segmented__btn ${unit === 'imperial' ? 'segmented__btn--active' : ''}`}
            onClick={() => handleUnitSwitch('imperial')}
          >
            Imperial (ft·in / lbs)
          </button>
        </div>

        {/* Height & Weight Inputs */}
        {unit === 'metric' ? (
          <div className="form-grid">
            <label className="field">
              <span className="field__label">Height (cm)</span>
              <input
                type="number"
                inputMode="decimal"
                min={90}
                max={250}
                placeholder="e.g. 172"
                value={heightCmInput}
                onChange={(e) => setHeightCmInput(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field__label">Weight (kg)</span>
              <input
                type="number"
                inputMode="decimal"
                min={28}
                max={280}
                step="0.5"
                placeholder="e.g. 70"
                value={weightKgInput}
                onChange={(e) => setWeightKgInput(e.target.value)}
              />
            </label>
          </div>
        ) : (
          <div className="form-grid">
            <div className="field">
              <span className="field__label">Height (ft / in)</span>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  type="number"
                  inputMode="numeric"
                  min={3}
                  max={8}
                  placeholder="ft"
                  value={feetInput}
                  onChange={(e) => setFeetInput(e.target.value)}
                />
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={11}
                  placeholder="in"
                  value={inchesInput}
                  onChange={(e) => setInchesInput(e.target.value)}
                />
              </div>
            </div>
            <label className="field">
              <span className="field__label">Weight (lbs)</span>
              <input
                type="number"
                inputMode="decimal"
                min={65}
                max={600}
                placeholder="e.g. 155"
                value={lbsInput}
                onChange={(e) => setLbsInput(e.target.value)}
              />
            </label>
          </div>
        )}

        {/* Live BMI Card */}
        <div className="bmi-panel">
          {bmiSummary ? (
            <>
              <div className="bmi-panel__top">
                <div>
                  <span className="bmi-panel__score">{bmiSummary.bmi}</span>
                  <span className="bmi-panel__unit">BMI</span>
                </div>
                <span className="phase-badge">
                  <Activity size={12} />
                  <span>{bmiSummary.category}</span>
                </span>
              </div>

              <div className="bmi-bar" aria-hidden="true">
                <div className="bmi-bar__track" />
                <div
                  className="bmi-bar__marker"
                  style={{ left: `${bmiMarkerPct}%` }}
                />
              </div>

              <p style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
                {bmiSummary.guidance}
              </p>
            </>
          ) : (
            <p style={{ fontSize: '13px', color: 'var(--ink-muted)' }}>
              Enter your height and weight to calculate your BMI, tailor cardio/strength pacing, and personalize calorie burn estimates.
            </p>
          )}
        </div>

        {/* Intensity / Pacing Mode */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <span className="field__label">
            <Sparkles size={12} style={{ verticalAlign: 'middle', marginRight: '4px' }} />
            Adaptive Workout Pacing
          </span>
          <div className="pref-list">
            {PREF_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                className={`pref-item ${preference === opt.id ? 'pref-item--active' : ''}`}
                onClick={() => setPreference(opt.id)}
              >
                <div className="pref-item__title">{opt.label}</div>
                <div className="pref-item__desc">{opt.desc}</div>
              </button>
            ))}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            paddingTop: '4px',
          }}
        >
          <button
            type="button"
            className="btn btn--sm btn--soft"
            onClick={() => {
              onSave({
                heightCm: null,
                weightKg: null,
                unit,
                preference: 'auto',
              });
              onClose();
            }}
          >
            Reset
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              onSave(liveProfile);
              onClose();
            }}
          >
            <Flame size={16} />
            <span>Apply Profile</span>
          </button>
        </div>
      </div>
    </div>
  );
};
