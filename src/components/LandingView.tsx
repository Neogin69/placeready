import { ArrowUpRight, Compass, Gauge, TrendingUp } from 'lucide-react';
import { useRef } from 'react';
import { useGsapPage } from '../lib/useGsapMotion';

interface LandingViewProps {
  onStart: () => void;
}

export function LandingView({ onStart }: LandingViewProps) {
  const rootRef = useRef<HTMLElement>(null);
  useGsapPage(rootRef, []);

  return (
    <main
      ref={rootRef}
      className="min-h-[calc(100dvh-64px)] flex flex-col items-center justify-center px-6 py-16 sm:py-24"
    >
      <div className="max-w-5xl mx-auto flex flex-col items-center text-center">
        <h1
          data-gsap="hero"
          className="text-[clamp(2.65rem,6.4vw,5.1rem)] font-bold tracking-[-0.04em] leading-[1.03] text-slate-950 dark:text-white mb-6"
          style={{ textWrap: 'balance' }}
        >
          Know where you stand
          <br />
          for campus placements.
        </h1>

        <p
          data-gsap="hero"
          className="text-[clamp(1.05rem,1.9vw,1.25rem)] text-slate-700 dark:text-slate-200/90 max-w-2xl leading-relaxed mb-10"
        >
          Honest odds, real eligibility checks, and a practical 90-day roadmap for college students in India.
        </p>

        <div data-gsap="hero">
          <button
            type="button"
            data-gsap-hover="btn"
            onClick={onStart}
            className="pr-btn-primary min-h-[54px] px-9 rounded-full text-[16px] font-semibold tracking-[-0.01em] inline-flex items-center gap-2 cursor-pointer"
          >
            <span>Check my chances</span>
            <ArrowUpRight data-gsap="arrow" className="w-4 h-4" />
          </button>
        </div>

        {/* 3-pillar frosted architectural card strip with GSAP hover lift */}
        <div className="mt-16 grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-4xl text-left">
          <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
            <Gauge className="w-5 h-5 text-[#2563EB] dark:text-[#2DD4BF] mb-3" />
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Transparent odds
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              Logistic regression model bounded honestly between 5% and 95%—never guesswork.
            </p>
          </div>
          <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
            <TrendingUp className="w-5 h-5 text-[#059669] dark:text-[#34D399] mb-3" />
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              One-step gains
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              See which changeable skill or backlog moves your odds fastest before drives open.
            </p>
          </div>
          <div data-gsap="card" data-gsap-hover="card" className="glass-card rounded-[20px] p-5 cursor-default">
            <Compass className="w-5 h-5 text-[#D97706] dark:text-[#FBBF24] mb-3" />
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              90-day roadmap
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
              Track daily prep milestones and progress history across every check you run.
            </p>
          </div>
        </div>
      </div>
    </main>
  );
}
