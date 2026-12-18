import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BodyProfileModal } from './components/BodyProfileModal';
import { CoachHud } from './components/CoachHud';
import { CompleteSlide } from './components/CompleteSlide';
import { ExerciseSlide } from './components/ExerciseSlide';
import { HeroSlide } from './components/HeroSlide';
import { InfoModal, InfoTab } from './components/InfoModal';
import {
  PLANS,
  PlanId,
  getRecommendedPlanForToday,
} from './data/routines';
import { coachAudio } from './utils/audio';
import {
  BodyProfile,
  adaptStepsForProfile,
  loadBodyProfile,
  saveBodyProfile,
} from './utils/bodyProfile';

interface SlideControls {
  toggle: () => void;
  reset: () => void;
  pause: () => void;
}

function getInitialTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem('dr-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore
  }
  if (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  ) {
    return 'dark';
  }
  return 'light';
}

export const App: React.FC = () => {
  const recommendedPlan = useMemo(() => getRecommendedPlanForToday(), []);
  const [selectedPlan, setSelectedPlan] = useState<PlanId>(recommendedPlan);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [bodyProfile, setBodyProfile] = useState<BodyProfile>(loadBodyProfile);
  const [profileOpen, setProfileOpen] = useState(false);
  const [infoTab, setInfoTab] = useState<InfoTab | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [autoStartTarget, setAutoStartTarget] = useState<{
    index: number;
    signal: number;
  }>({ index: -1, signal: 0 });

  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);
  const [soundOn, setSoundOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dr-sound') !== '0';
    } catch {
      return true;
    }
  });
  const [voiceOn, setVoiceOn] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dr-voice') === '1';
    } catch {
      return false;
    }
  });
  const [autoAdvance, setAutoAdvance] = useState<boolean>(() => {
    try {
      return localStorage.getItem('dr-auto') === '1';
    } catch {
      return false;
    }
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [anyTimerRunning, setAnyTimerRunning] = useState(false);

  const feedRef = useRef<HTMLElement | null>(null);
  const slideRefs = useRef<(HTMLElement | null)[]>([]);
  const controlsMapRef = useRef<Map<number, SlideControls>>(new Map());
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const plan = PLANS[selectedPlan];
  const steps = useMemo(
    () => adaptStepsForProfile(plan.steps, bodyProfile),
    [plan.steps, bodyProfile],
  );
  const totalSlides = steps.length > 0 ? steps.length + 2 : 1;
  const totalDurationSec = useMemo(
    () => steps.reduce((acc, s) => acc + s.durationSec, 0),
    [steps],
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('dr-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    coachAudio.soundEnabled = soundOn;
    try {
      localStorage.setItem('dr-sound', soundOn ? '1' : '0');
    } catch {
      // ignore
    }
  }, [soundOn]);

  useEffect(() => {
    coachAudio.voiceEnabled = voiceOn;
    try {
      localStorage.setItem('dr-voice', voiceOn ? '1' : '0');
    } catch {
      // ignore
    }
  }, [voiceOn]);

  useEffect(() => {
    try {
      localStorage.setItem('dr-auto', autoAdvance ? '1' : '0');
    } catch {
      // ignore
    }
  }, [autoAdvance]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Screen Wake Lock during active workout timer
  useEffect(() => {
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };
    if (!nav.wakeLock) return;

    const acquire = async () => {
      try {
        if (anyTimerRunning && document.visibilityState === 'visible') {
          wakeLockRef.current = await nav.wakeLock!.request('screen');
        }
      } catch {
        // ignore
      }
    };

    const release = async () => {
      try {
        await wakeLockRef.current?.release();
      } catch {
        // ignore
      } finally {
        wakeLockRef.current = null;
      }
    };

    if (anyTimerRunning) {
      void acquire();
    } else {
      void release();
    }

    const onVis = () => {
      if (document.visibilityState === 'visible' && anyTimerRunning) {
        void acquire();
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      document.removeEventListener('visibilitychange', onVis);
      void release();
    };
  }, [anyTimerRunning]);

  // Track active slide via IntersectionObserver
  useEffect(() => {
    const root = feedRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const idxAttr = (entry.target as HTMLElement).dataset.slideIndex;
            if (idxAttr !== undefined) {
              setActiveSlideIndex(Number(idxAttr));
            }
          }
        }
      },
      { root, threshold: 0.55 },
    );

    const els = slideRefs.current.slice(0, totalSlides);
    els.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, [selectedPlan, totalSlides]);

  const jumpToSlide = useCallback(
    (index: number, autoStart = false) => {
      const clamped = Math.max(0, Math.min(totalSlides - 1, index));
      const target = slideRefs.current[clamped];
      if (target) {
        target.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        if (autoStart && clamped >= 1 && clamped <= steps.length) {
          setAutoStartTarget((prev) => ({
            index: clamped,
            signal: prev.signal + 1,
          }));
        }
      }
    },
    [totalSlides, reducedMotion, steps.length],
  );

  const handleToggleSound = useCallback(() => {
    setSoundOn((prev) => {
      const next = !prev;
      coachAudio.soundEnabled = next;
      if (next) {
        void coachAudio.cue('test');
        showToast('Audio chimes ON');
      } else {
        showToast('Audio chimes muted');
      }
      return next;
    });
  }, [showToast]);

  const handleToggleVoice = useCallback(() => {
    setVoiceOn((prev) => {
      const next = !prev;
      coachAudio.voiceEnabled = next;
      if (next) {
        coachAudio.speak('Voice coach enabled.', true);
        showToast('Voice coach ON');
      } else {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
        }
        showToast('Voice coach OFF');
      }
      return next;
    });
  }, [showToast]);

  const handleToggleAutoAdvance = useCallback(() => {
    setAutoAdvance((prev) => {
      const next = !prev;
      showToast(
        next
          ? 'Auto-Flow ON — steps auto-start & advance'
          : 'Auto-Flow OFF — manual control',
      );
      return next;
    });
  }, [showToast]);

  const handleSelectPlan = useCallback((planId: PlanId) => {
    setSelectedPlan(planId);
    setCompletedIds(new Set());
    setActiveSlideIndex(0);
    setAnyTimerRunning(false);
    controlsMapRef.current.clear();
    if (feedRef.current) {
      feedRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  const handleSaveProfile = useCallback(
    (next: BodyProfile) => {
      setBodyProfile(next);
      saveBodyProfile(next);
      showToast('Body profile updated');
    },
    [showToast],
  );

  const handleCompleteStep = useCallback((stepId: string) => {
    setCompletedIds((prev) => {
      if (prev.has(stepId)) return prev;
      const next = new Set(prev);
      next.add(stepId);
      return next;
    });
  }, []);

  const registerControls = useCallback(
    (slideIndex: number, controls: SlideControls) => {
      controlsMapRef.current.set(slideIndex, controls);
    },
    [],
  );

  // Keyboard navigation & quick controls
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      if (e.key === 'Escape') {
        if (profileOpen) setProfileOpen(false);
        else if (infoTab) setInfoTab(null);
        else if (drawerOpen) setDrawerOpen(false);
        return;
      }

      if (drawerOpen || profileOpen || infoTab) return;

      switch (e.key) {
        case 'ArrowDown':
        case 'PageDown':
        case 'j':
        case 'J':
          e.preventDefault();
          jumpToSlide(activeSlideIndex + 1);
          break;
        case 'ArrowUp':
        case 'PageUp':
        case 'k':
        case 'K':
          e.preventDefault();
          jumpToSlide(activeSlideIndex - 1);
          break;
        case ' ':
          e.preventDefault();
          if (activeSlideIndex === 0 && steps.length > 0) {
            void coachAudio.unlock();
            jumpToSlide(1, autoAdvance);
          } else {
            controlsMapRef.current.get(activeSlideIndex)?.toggle();
          }
          break;
        case 'r':
        case 'R':
          controlsMapRef.current.get(activeSlideIndex)?.reset();
          break;
        case 'm':
        case 'M':
          handleToggleSound();
          break;
        case 'v':
        case 'V':
          handleToggleVoice();
          break;
        case 'a':
        case 'A':
          handleToggleAutoAdvance();
          break;
        case 't':
        case 'T':
          setTheme((t) => (t === 'dark' ? 'light' : 'dark'));
          break;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeSlideIndex,
    drawerOpen,
    profileOpen,
    infoTab,
    jumpToSlide,
    steps.length,
    autoAdvance,
    handleToggleSound,
    handleToggleVoice,
    handleToggleAutoAdvance,
  ]);

  const hasProfile = Boolean(bodyProfile.heightCm && bodyProfile.weightKg);

  return (
    <>
      <CoachHud
        planId={selectedPlan}
        steps={steps}
        activeSlideIndex={activeSlideIndex}
        completedIds={completedIds}
        soundOn={soundOn}
        voiceOn={voiceOn}
        autoAdvance={autoAdvance}
        hasProfile={hasProfile}
        theme={theme}
        drawerOpen={drawerOpen}
        onToggleSound={handleToggleSound}
        onToggleVoice={handleToggleVoice}
        onToggleAutoAdvance={handleToggleAutoAdvance}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenProfile={() => setProfileOpen(true)}
        onOpenGuide={() => setInfoTab('guide')}
        onSetDrawerOpen={setDrawerOpen}
        onJumpToSlide={(idx) => jumpToSlide(idx, false)}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}

      <main ref={feedRef} className="feed-container">
        <HeroSlide
          selectedPlan={selectedPlan}
          recommendedPlan={recommendedPlan}
          adaptedSteps={steps}
          bodyProfile={bodyProfile}
          autoAdvance={autoAdvance}
          onSelectPlan={handleSelectPlan}
          onBegin={() => {
            void coachAudio.unlock();
            jumpToSlide(1, autoAdvance);
          }}
          onOpenProfile={() => setProfileOpen(true)}
          onOpenInfo={(tab) => setInfoTab(tab)}
          slideRef={(el) => {
            slideRefs.current[0] = el;
          }}
        />

        {steps.map((step, idx) => {
          const slideIdx = idx + 1;
          return (
            <ExerciseSlide
              key={`${selectedPlan}-${step.id}-${step.durationSec}`}
              step={step}
              stepNumber={idx + 1}
              totalSteps={steps.length}
              slideIndex={slideIdx}
              isActiveSlide={activeSlideIndex === slideIdx}
              autoAdvance={autoAdvance}
              autoStartSignal={
                autoStartTarget.index === slideIdx ? autoStartTarget.signal : 0
              }
              reducedMotion={reducedMotion}
              isCompleted={completedIds.has(step.id)}
              registerControls={registerControls}
              onCompleteStep={handleCompleteStep}
              onNextSlide={(autoStartNext) =>
                jumpToSlide(slideIdx + 1, Boolean(autoStartNext))
              }
              onRunningChange={setAnyTimerRunning}
              slideRef={(el) => {
                slideRefs.current[slideIdx] = el;
              }}
            />
          );
        })}

        {steps.length > 0 && (
          <CompleteSlide
            planId={selectedPlan}
            completedCount={completedIds.size}
            totalSteps={steps.length}
            totalDurationSec={totalDurationSec}
            slideIndex={steps.length + 1}
            onBackToStart={() => jumpToSlide(0, false)}
            slideRef={(el) => {
              slideRefs.current[steps.length + 1] = el;
            }}
          />
        )}
      </main>

      {profileOpen && (
        <BodyProfileModal
          profile={bodyProfile}
          onSave={handleSaveProfile}
          onClose={() => setProfileOpen(false)}
        />
      )}

      {infoTab && (
        <InfoModal initialTab={infoTab} onClose={() => setInfoTab(null)} />
      )}
    </>
  );
};

export default App;
