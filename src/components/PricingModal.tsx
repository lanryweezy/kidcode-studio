import React, { useState, useEffect, useMemo } from 'react';
import { X, Check, Zap, Rocket, Star, ShieldCheck, Building2, Lock } from 'lucide-react';
import { PlanType } from '../types';

interface PricingModalProps {
  currentPlan: PlanType;
  onClose: () => void;
  onUpgrade: (plan: PlanType) => void;
}

const PricingModal: React.FC<PricingModalProps> = ({ currentPlan, onClose, onUpgrade }) => {
  const [billing, setBilling] = useState<'monthly' | 'yearly'>('yearly');
  const [pendingPlan, setPendingPlan] = useState<PlanType | null>(null);
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState('');
  const [schoolContactSent, setSchoolContactSent] = useState(false);

  // Simple COPPA parental gate math challenge for paid plan actions
  const challenge = useMemo(() => {
    const a = 7 + Math.floor(Math.random() * 6);
    const b = 4 + Math.floor(Math.random() * 5);
    return { a, b, answer: a * b };
  }, [pendingPlan]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingPlan) {
          setPendingPlan(null);
        } else {
          onClose();
        }
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [onClose, pendingPlan]);

  const plans = [
    {
      id: 'free' as PlanType,
      name: 'Starter',
      monthlyPrice: 0,
      yearlyPrice: 0,
      description: 'Everything a young creator needs to start coding games, apps, and circuits.',
      features: [
        'All 5 Creative Studios (Game, App, Circuit, Voxel, CAD)',
        'Built-in SVG Sprite & Pixel Art Studio',
        'Local-first project saves (no account required)',
        'Offline Kid Coding Helper & Interactive Tutorials',
      ],
      color: 'bg-slate-100',
      buttonClass: 'bg-slate-800 text-white hover:bg-slate-900',
      icon: Star,
    },
    {
      id: 'maker' as PlanType,
      name: 'Maker Family',
      monthlyPrice: 9,
      yearlyPrice: 86, // Exact 20% off $108/yr
      description: 'For young builders ready to unlock AI tutoring, 3D exports, and custom sound.',
      features: [
        'Everything in Starter',
        'Kid-Safe AI Coding Tutor & Auto-Debugger',
        'AI SVG Sprite & Voxel 3D Generator',
        'Export standalone playable HTML5 games',
        'Full Parental Controls & AI toggle',
      ],
      color: 'bg-violet-600',
      buttonClass: 'bg-violet-600 text-white hover:bg-violet-700',
      popular: true,
      icon: Zap,
    },
    {
      id: 'inventor' as PlanType,
      name: 'Inventor Pro',
      monthlyPrice: 19,
      yearlyPrice: 182, // Exact 20% off $228/yr
      description: 'For STEM labs, hardware hobbyists, and families with multiple creators.',
      features: [
        'Everything in Maker Family',
        '3D CAD STL/OBJ/GLTF export for 3D printing',
        'Advanced Circuit Lab oscilloscope & Arduino export',
        'Up to 4 student creator profiles on device',
        'Priority support for parents & mentors',
      ],
      color: 'bg-indigo-600',
      buttonClass: 'bg-indigo-600 text-white hover:bg-indigo-700',
      icon: Rocket,
    },
  ];

  const handlePlanClick = (planId: PlanType) => {
    if (planId === currentPlan) return;
    if (planId === 'free') {
      onUpgrade('free');
      return;
    }
    setGateAnswer('');
    setGateError('');
    setPendingPlan(planId);
  };

  const handleVerifyParentGate = (e: React.FormEvent) => {
    e.preventDefault();
    if (parseInt(gateAnswer.trim(), 10) !== challenge.answer) {
      setGateError('That answer is not quite right. Please ask a parent or guardian to help.');
      return;
    }
    if (pendingPlan) {
      onUpgrade(pendingPlan);
      setPendingPlan(null);
    }
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[70] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="KidCode Studio Plans"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 sm:p-8 text-center bg-slate-50 border-b border-slate-200 relative">
          <button
            onClick={onClose}
            aria-label="Close pricing modal"
            className="absolute top-5 right-5 p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded-full transition-colors"
          >
            <X size={22} />
          </button>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-violet-100 text-violet-700 text-xs font-bold uppercase tracking-wider mb-3">
            <ShieldCheck size={14} /> Parent-Approved Plans
          </div>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-2">
            Simple Plans for Kids, Families &amp; Schools
          </h2>
          <p className="text-slate-500 text-sm max-w-xl mx-auto">
            Start building free forever. Upgrade anytime with a parent or guardian to unlock full AI tutoring and pro exports.
          </p>

          {/* Billing Toggle */}
          <div className="flex items-center justify-center gap-4 mt-5">
            <span className={`font-bold text-sm ${billing === 'monthly' ? 'text-slate-900' : 'text-slate-500'}`}>
              Monthly
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={billing === 'yearly'}
              aria-label="Toggle yearly billing"
              onClick={() => setBilling((b) => (b === 'monthly' ? 'yearly' : 'monthly'))}
              className={`w-14 h-7 rounded-full relative transition-colors duration-300 ${
                billing === 'yearly' ? 'bg-violet-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`absolute top-1 w-5 h-5 bg-white shadow-sm rounded-full transition-all duration-300 ${
                  billing === 'monthly' ? 'left-1' : 'left-8'
                }`}
              />
            </button>
            <span className={`font-bold text-sm ${billing === 'yearly' ? 'text-slate-900' : 'text-slate-500'}`}>
              Yearly <span className="text-emerald-600 text-xs font-extrabold">(Save 20%)</span>
            </span>
          </div>
        </div>

        {/* Plans Grid */}
        <div className="flex-1 overflow-y-auto p-6 sm:p-8 bg-white space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const isCurrent = currentPlan === plan.id;
              const Icon = plan.icon;
              const price = billing === 'monthly' ? plan.monthlyPrice : plan.yearlyPrice;
              const isDowngrade = plan.id === 'free' && currentPlan !== 'free';

              return (
                <div
                  key={plan.id}
                  className={`relative rounded-2xl p-6 border-2 transition-all flex flex-col ${
                    plan.popular
                      ? 'border-violet-500 shadow-xl bg-gradient-to-b from-violet-50/50 to-white'
                      : 'border-slate-200 hover:border-slate-300 shadow-sm'
                  }`}
                >
                  {plan.popular && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-violet-600 text-white text-[11px] font-bold px-3.5 py-1 rounded-full shadow-md flex items-center gap-1">
                      <Star size={11} fill="currentColor" /> MOST POPULAR
                    </div>
                  )}
                  {isCurrent && !plan.popular && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-800 text-white text-[10px] font-bold px-3 py-1 rounded-full">
                      CURRENT PLAN
                    </div>
                  )}

                  <div className="flex items-center gap-3 mb-4">
                    <div
                      className={`p-3 rounded-xl ${
                        plan.id === 'free' ? 'bg-slate-100 text-slate-700' : `${plan.color} text-white`
                      }`}
                    >
                      <Icon size={22} />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-slate-900">{plan.name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black text-slate-900">${price}</span>
                        <span className="text-sm text-slate-500">
                          {price === 0 ? 'forever' : `/${billing === 'monthly' ? 'mo' : 'yr'}`}
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-sm text-slate-600 mb-5 min-h-[40px]">{plan.description}</p>

                  <div className="space-y-2.5 mb-6 flex-1">
                    {plan.features.map((feat, i) => (
                      <div key={i} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <div className="mt-0.5 p-0.5 bg-emerald-100 text-emerald-600 rounded-full shrink-0">
                          <Check size={11} strokeWidth={3} />
                        </div>
                        <span>{feat}</span>
                      </div>
                    ))}
                  </div>

                  <button
                    onClick={() => handlePlanClick(plan.id)}
                    disabled={isCurrent}
                    className={`w-full py-3 rounded-xl font-bold text-sm transition-all ${
                      isCurrent
                        ? 'bg-slate-100 text-slate-500 cursor-default'
                        : `${plan.buttonClass} shadow-md`
                    }`}
                  >
                    {isCurrent
                      ? 'Current Plan'
                      : isDowngrade
                        ? 'Switch to Starter'
                        : `Select ${plan.name}`}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Schools & Classrooms Banner */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-100 text-emerald-700 shrink-0">
                <Building2 size={22} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Schools, Coding Clubs &amp; Districts</h3>
                <p className="text-xs sm:text-sm text-slate-600">
                  Volume seat licensing, Chromebook PWA deployment, zero student PII, and teacher curriculum packs.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSchoolContactSent(true)}
              className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shrink-0 transition-colors"
            >
              {schoolContactSent ? 'Pilot Info Copied / Requested' : 'Request School Pilot'}
            </button>
          </div>
          {schoolContactSent && (
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-center font-medium">
              School pilot inquiries: email schools@kidcodestudio.com or connect your district procurement portal. All studio tools work free locally for classroom evaluation.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span className="flex items-center gap-1.5">
            <Lock size={13} className="text-slate-400" />
            Parental verification required before changing paid plans. Preview activation runs locally on this device.
          </span>
          <div className="flex items-center gap-4">
            <a href="/privacy.html" target="_blank" rel="noopener noreferrer" className="hover:text-violet-600 underline">
              Privacy Policy
            </a>
            <a href="/terms.html" target="_blank" rel="noopener noreferrer" className="hover:text-violet-600 underline">
              Terms of Service
            </a>
          </div>
        </div>
      </div>

      {/* Parental Gate Sub-Modal */}
      {pendingPlan && (
        <div
          className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPendingPlan(null)}
        >
          <form
            onSubmit={handleVerifyParentGate}
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 max-w-sm w-full p-6 space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-violet-100 text-violet-700">
                <ShieldCheck size={22} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Grown-Up Check</h3>
                <p className="text-xs text-slate-500">Ask a parent or guardian to confirm this plan change.</p>
              </div>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1">
                Solve to continue
              </p>
              <p className="text-2xl font-black text-slate-900">
                What is {challenge.a} x {challenge.b}?
              </p>
            </div>
            <input
              type="number"
              inputMode="numeric"
              value={gateAnswer}
              onChange={(e) => {
                setGateAnswer(e.target.value);
                setGateError('');
              }}
              placeholder="Enter answer"
              autoFocus
              className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-center font-bold text-lg focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
            {gateError && <p className="text-xs text-red-600 font-medium">{gateError}</p>}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPendingPlan(null)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-bold text-sm"
              >
                Confirm Plan
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PricingModal;
