'use client';

import { useGSAP } from '@gsap/react';
import { ALLERGENS, CITIES, DIETS } from '@twiggy/contracts/vocabulary';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { type PointerEvent, useEffect, useRef, useState } from 'react';
import {
  AllergenArtwork,
  CityMonogram,
  DabbaStackGraphic,
  HeroKadaiFeast,
  VoiceWaveSculpture,
} from './artwork';
import { ArrowDownIcon, DabbaMark, DietSymbol, LockLatchIcon, ShieldCheckIcon } from './icons';

gsap.registerPlugin(ScrollTrigger);

const DIET_COPY: Record<
  (typeof DIETS)[number],
  { label: string; devanagari: string; summary: string }
> = {
  veg: {
    label: 'Vegetarian',
    devanagari: 'शाकाहारी',
    summary: 'Only vegetarian kitchens and dishes enter your conversation — meat and egg stay out.',
  },
  jain: {
    label: 'Jain',
    devanagari: 'जैन',
    summary:
      'Strictly Jain-compliant dishes only, respected automatically before anything is offered.',
  },
  eggetarian: {
    label: 'Eggetarian',
    devanagari: 'अंडाहारी',
    summary: 'Vegetarian dishes and egg preparations are welcome; meat stays filtered out.',
  },
  nonveg: {
    label: 'Non-vegetarian',
    devanagari: 'मांसाहारी',
    summary: 'Every category stays open while your saved allergies and rupee ceiling still hold.',
  },
};

const ALLERGEN_LABEL: Record<(typeof ALLERGENS)[number], string> = {
  dairy: 'Dairy',
  egg: 'Egg',
  gluten: 'Gluten',
  peanut: 'Peanut',
  shellfish: 'Shellfish',
  soy: 'Soy',
  tree_nut: 'Tree nut',
};

export function LandingStory({
  onJumpToAuth,
  children,
}: {
  onJumpToAuth: (mode: 'signup' | 'login') => void;
  children: React.ReactNode;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const lenisRef = useRef<Lenis | null>(null);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [previewDiet, setPreviewDiet] = useState<(typeof DIETS)[number]>('veg');
  const [dabbaOpen, setDabbaOpen] = useState(false);

  // Smooth scrolling via Lenis, skipped cleanly when prefers-reduced-motion is enabled.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.4,
    });
    lenisRef.current = lenis;

    const onScroll = () => ScrollTrigger.update();
    lenis.on('scroll', onScroll);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.off('scroll', onScroll);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Scroll-driven choreography via GSAP + ScrollTrigger with matchMedia safety.
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.from('.hero-stagger', {
          y: 26,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform',
        });

        gsap.to('.hero-kadai-parallax', {
          yPercent: -8,
          rotate: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: '.act-hero',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.9,
          },
        });

        gsap.utils.toArray<HTMLElement>('.story-drift').forEach((el) => {
          gsap.fromTo(
            el,
            { y: 24 },
            {
              y: -12,
              ease: 'none',
              scrollTrigger: {
                trigger: el,
                start: 'top 95%',
                end: 'bottom 15%',
                scrub: 0.8,
              },
            },
          );
        });

        gsap.fromTo(
          '.allergen-tile',
          { y: 22 },
          {
            y: 0,
            stagger: 0.05,
            duration: 0.55,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: '.act-guardrails',
              start: 'top 82%',
              once: true,
            },
          },
        );
      });
    },
    { scope: rootRef },
  );

  const handleHeroPointer = (event: PointerEvent<HTMLElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
    setPointer({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
  };

  const scrollToSection = (id: string, authMode?: 'signup' | 'login') => {
    if (authMode) onJumpToAuth(authMode);
    const target = document.getElementById(id);
    if (!target) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, { offset: -64 });
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div ref={rootRef} className="min-h-dvh w-full overflow-x-clip bg-alabaster text-ink">
      {/* Sticky Architectural Masthead — immediate jump to sign-up and sign-in */}
      <header className="sticky top-0 z-30 border-b-2 border-ink bg-haldi">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-2 px-3.5 py-2 sm:px-6 lg:px-10">
          <a
            href="#top"
            className="inline-flex min-h-11 shrink-0 items-center gap-2 text-ink focus-visible:rounded-lg"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('top');
            }}
          >
            <DabbaMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <span className="whitespace-nowrap font-display text-base font-extrabold tracking-[-0.03em] sm:text-xl">
              Twiggy Genie
            </span>
          </a>

          <nav aria-label="Story sections" className="hidden items-center gap-1 lg:flex">
            {[
              { id: 'talk', label: 'Order by talking' },
              { id: 'guardrails', label: 'Diet & allergies' },
              { id: 'confirm-gate', label: 'Before you say yes' },
            ].map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection(item.id);
                }}
                className="inline-flex min-h-11 items-center rounded-full px-3.5 text-sm font-semibold text-ink transition hover:bg-ink/10"
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <a
              href="#join"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('join', 'login');
              }}
              className="inline-flex min-h-11 items-center justify-center rounded-full border-2 border-ink bg-alabaster px-3 text-xs font-bold text-ink transition hover:bg-ink hover:text-alabaster sm:px-4 sm:text-sm"
            >
              Log in
            </a>
            <a
              href="#join"
              onClick={(e) => {
                e.preventDefault();
                scrollToSection('join', 'signup');
              }}
              className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full border-2 border-ink bg-ink px-3.5 text-xs font-bold text-alabaster transition hover:border-mirch hover:bg-mirch sm:px-5 sm:text-sm"
            >
              <span>Join now</span>
              <ArrowDownIcon className="hidden h-4 w-4 sm:inline" />
            </a>
          </div>
        </div>
      </header>

      <main id="top">
        {/* ============================================================
            ACT I — THE OPENING STAGE (Full-viewport saturated Haldi)
           ============================================================ */}
        <section
          className="act-hero relative flex min-h-[calc(100dvh-62px)] flex-col justify-between border-b-2 border-ink bg-haldi"
          onPointerMove={handleHeroPointer}
          onPointerLeave={() => setPointer({ x: 0, y: 0 })}
        >
          <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 items-center gap-6 px-4 pt-5 pb-8 sm:px-6 sm:pt-10 sm:pb-12 lg:grid-cols-12 lg:gap-10 lg:px-10 lg:py-12">
            {/* Monumental Editorial Typography Column */}
            <div className="space-y-4 sm:space-y-6 lg:col-span-7">
              <div className="hero-stagger flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-b-2 border-ink/25 pb-4 text-xs font-bold text-ink sm:text-sm">
                <span>Six Indian cities</span>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-mirch" />
                <span>Prices in ₹</span>
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-mirch" />
                <span>Cash on delivery</span>
              </div>

              <div className="hero-stagger space-y-3">
                <h1 className="font-display text-[clamp(3rem,8.5vw,7.4rem)] leading-[0.9] font-extrabold tracking-[-0.048em] text-ink">
                  Say what
                  <br />
                  you crave.
                </h1>
                <p
                  lang="hi"
                  className="font-devanagari text-[clamp(1.35rem,2.9vw,2.35rem)] leading-snug font-bold tracking-[-0.01em] text-ink"
                >
                  स्वाद आपका, नियम आपके
                </p>
              </div>

              <p className="hero-stagger max-w-xl text-base leading-relaxed font-medium text-ink sm:text-lg lg:text-[1.22rem]">
                Order food in English, Hinglish, or हिंदी. Your diet, allergies, and rupee budget
                hold on every dish — and nothing is ordered until you say yes.
              </p>

              <div className="hero-stagger flex flex-wrap items-center gap-3.5 pt-2">
                <a
                  href="#join"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('join', 'signup');
                  }}
                  className="btn-ink px-6 py-3.5 text-base"
                >
                  <span>Set your rules &amp; start</span>
                  <ArrowDownIcon className="h-4 w-4" />
                </a>
                <a
                  href="#join"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('join', 'login');
                  }}
                  className="inline-flex min-h-11 items-center px-2 text-sm font-bold text-ink underline decoration-ink/60 decoration-2 underline-offset-4 transition hover:text-mirch-deep hover:decoration-mirch-deep sm:text-base"
                >
                  Already have an account? Log in
                </a>
              </div>
            </div>

            {/* Volumetric Overhead Brass Kadai Paneer Centerpiece */}
            <div className="hero-kadai-parallax relative mx-auto w-full max-w-[420px] lg:col-span-5 lg:max-w-[540px]">
              <HeroKadaiFeast px={pointer.x} py={pointer.y} className="h-auto w-full" />
              <div className="mt-2 flex items-center justify-between border-t-2 border-ink/25 pt-3 text-xs font-bold text-ink sm:text-sm">
                <span>Kadai Paneer — illustrated plate</span>
                <span className="tabular-nums">English · Hinglish · हिंदी</span>
              </div>
            </div>
          </div>

          {/* Kinetic Six-City Architectural Rail */}
          <div className="shrink-0 overflow-hidden border-t-2 border-ink bg-ink py-4 text-alabaster">
            <div className="animate-marquee flex w-max items-center gap-8 px-4 sm:gap-12">
              {[...CITIES, ...CITIES].map((city, idx) => (
                <div
                  key={`${city}-${idx}`}
                  className="inline-flex shrink-0 items-center gap-3 text-base font-bold tracking-[-0.01em] sm:text-lg"
                >
                  <CityMonogram city={city} className="h-6 w-6 text-haldi" />
                  <span className="font-display">{city}</span>
                  <span aria-hidden="true" className="ml-4 h-2 w-2 rotate-45 bg-mirch" />
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================
            ACT II — ORDER BY TALKING (Full-bleed crisp Alabaster field)
           ============================================================ */}
        <section
          id="talk"
          className="scroll-mt-16 border-b-2 border-ink bg-alabaster py-16 sm:py-24 lg:py-28"
        >
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-10">
            <div className="space-y-6 lg:col-span-5">
              <div className="flex items-baseline gap-4">
                <span
                  aria-hidden="true"
                  className="story-drift font-display text-6xl leading-none font-extrabold tracking-[-0.05em] text-mirch sm:text-7xl"
                >
                  01
                </span>
                <span className="text-sm font-bold text-ink-muted">Order by talking</span>
              </div>

              <h2 className="font-display text-[clamp(2.15rem,4.6vw,4rem)] leading-[0.98] font-extrabold tracking-[-0.035em] text-ink">
                Talk the way you actually think about dinner.
              </h2>

              <p className="text-base leading-relaxed text-ink-muted sm:text-lg">
                Type or speak in English, Hinglish, or हिंदी. Name a craving, a spice mood, or a
                rupee limit. Genie searches within your saved diet and allergies — no endless filter
                checkboxes every evening.
              </p>

              {/* Sculpted Acoustic Ribbon + Three Real Languages */}
              <div className="border-t-2 border-ink pt-5">
                <VoiceWaveSculpture className="h-20 w-full max-w-xs" />
                <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-ink/18 pt-4 text-sm">
                  <div>
                    <dt className="font-display font-bold text-ink">English</dt>
                    <dd className="mt-0.5 text-ink-muted">Plain requests</dd>
                  </div>
                  <div>
                    <dt className="font-display font-bold text-ink">Hinglish</dt>
                    <dd className="mt-0.5 text-ink-muted">Natural mix</dd>
                  </div>
                  <div>
                    <dt lang="hi" className="font-devanagari font-bold text-ink">
                      हिंदी
                    </dt>
                    <dd className="mt-0.5 text-ink-muted">Devanagari</dd>
                  </div>
                </dl>
              </div>
            </div>

            {/* Editorial Staged Example — open architectural spread, zero double-nested boxes */}
            <div className="flex flex-col justify-between lg:col-span-7 lg:border-l-2 lg:border-ink lg:pl-10">
              <div>
                {/* Example header rule */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-ink pb-4">
                  <span className="inline-flex items-center gap-2 font-display text-base font-extrabold text-mirch-deep">
                    <span aria-hidden="true" className="h-2.5 w-2.5 rotate-45 bg-mirch" />
                    An example conversation
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs font-bold text-ink sm:text-sm">
                    <DietSymbol diet="veg" className="h-4 w-4 shrink-0" />
                    <span className="tabular-nums">Veg · No peanut · ₹300 limit</span>
                  </span>
                </div>

                {/* Spoken prompt slab */}
                <div className="mt-8 space-y-7">
                  <div className="ml-auto max-w-[94%] rounded-[1.75rem] rounded-br-md border-2 border-ink bg-haldi px-5 py-5 sm:max-w-[84%] sm:px-7 sm:py-6">
                    <p className="text-xs font-bold text-ink/80">You say</p>
                    <p className="mt-1.5 font-display text-2xl leading-snug font-extrabold tracking-[-0.02em] text-ink sm:text-3xl">
                      “Something spicy under ₹300 —{' '}
                      <span lang="hi" className="font-devanagari">
                        बिना मूंगफली
                      </span>
                      ”
                    </p>
                  </div>

                  {/* Genie structured reply — open architectural dossier */}
                  <div className="max-w-[96%] border-l-4 border-mirch pl-5 sm:max-w-[90%] sm:pl-7">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-mirch-deep">
                        Genie replies (example)
                      </span>
                      <span className="rounded-full bg-stone px-3 py-1 text-xs font-bold text-ink">
                        No peanut listed
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-baseline justify-between gap-4 border-b-2 border-ink/15 pb-4">
                      <div>
                        <p className="font-display text-3xl font-extrabold tracking-[-0.03em] text-ink sm:text-4xl">
                          Kadai Paneer
                        </p>
                        <p className="mt-1 text-base font-bold text-mirch-deep">Dosa Co 25</p>
                      </div>
                      <p className="font-display text-4xl font-extrabold tracking-[-0.03em] text-ink tabular-nums sm:text-5xl">
                        ₹272
                      </p>
                    </div>

                    <p className="mt-4 text-base leading-relaxed text-ink-muted sm:text-lg">
                      Kadai Paneer at Dosa Co 25 is 272 rupees, with no peanut listed. Shall I add
                      it to your cart?
                    </p>
                  </div>
                </div>
              </div>

              {/* Architectural rule footer */}
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t-2 border-ink pt-4 text-sm font-bold text-ink">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheckIcon className="h-4 w-4 text-mirch-deep" />
                  <span>Allergens and budget checked before Genie suggests</span>
                </span>
                <span className="text-ink-muted">Cash on delivery</span>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            ACT III — FOUR DIETS & SEVEN WALLS (Full-bleed Kashmiri Mirch)
           ============================================================ */}
        <section
          id="guardrails"
          data-surface="mirch"
          className="act-guardrails scroll-mt-16 border-b-2 border-ink bg-mirch py-14 text-alabaster sm:py-18 lg:py-20"
        >
          <div className="mx-auto max-w-[1380px] space-y-8 px-4 sm:px-6 lg:space-y-10 lg:px-10">
            <div className="grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex items-baseline gap-4">
                  <span
                    aria-hidden="true"
                    className="story-drift font-display text-6xl leading-none font-extrabold tracking-[-0.05em] text-haldi sm:text-7xl"
                  >
                    02
                  </span>
                  <span className="text-sm font-bold text-alabaster/90">
                    Diet, allergies &amp; rupee ceiling
                  </span>
                </div>
                <h2 className="font-display text-[clamp(2.2rem,5vw,4.35rem)] leading-[0.96] font-extrabold tracking-[-0.038em] text-alabaster">
                  Rules saved once.
                  <br />
                  Kept on every single dish.
                </h2>
              </div>

              <p className="text-base leading-relaxed font-medium text-alabaster/92 sm:text-lg lg:col-span-5">
                Pick your diet, mark any of seven allergens, and add an optional rupee budget per
                order. Genie carries those boundaries into every search and cart change.
              </p>
            </div>

            {/* Asymmetric Two-Wing Interactive Editorial Grid */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
              {/* Left Wing: Interactive 4-Diet Explorer + Optional Rupee Cap */}
              <div className="flex flex-col justify-between rounded-[2rem] border-2 border-ink bg-alabaster p-5 text-ink sm:p-7 lg:col-span-5">
                <div className="space-y-4">
                  <div>
                    <p className="text-xs font-bold text-mirch-deep">Four diets honoured</p>
                    <h3 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-ink">
                      Switch a diet to see the guardrail
                    </h3>
                  </div>

                  <div
                    className="grid grid-cols-2 gap-2.5"
                    role="tablist"
                    aria-label="Diet preview"
                  >
                    {DIETS.map((dietKey) => {
                      const active = previewDiet === dietKey;
                      return (
                        <button
                          key={dietKey}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setPreviewDiet(dietKey)}
                          className={`inline-flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border-2 px-3.5 py-2.5 text-left text-sm font-bold transition ${
                            active
                              ? 'border-ink bg-haldi text-ink'
                              : 'border-ink/20 bg-stone text-ink hover:border-ink'
                          }`}
                        >
                          <DietSymbol diet={dietKey} className="h-4 w-4 shrink-0" />
                          <span>{DIET_COPY[dietKey].label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border-2 border-ink bg-ink p-5 text-alabaster">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-display text-xl font-bold text-haldi">
                        {DIET_COPY[previewDiet].label}
                      </span>
                      <span
                        lang="hi"
                        className="font-devanagari text-base font-semibold text-ink-soft"
                      >
                        {DIET_COPY[previewDiet].devanagari}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-alabaster/90">
                      {DIET_COPY[previewDiet].summary}
                    </p>
                  </div>
                </div>

                {/* Budget ceiling note */}
                <div className="mt-6 flex items-center justify-between gap-4 border-t-2 border-ink/20 pt-5">
                  <div>
                    <p className="font-display text-base font-bold text-ink">
                      Optional ₹ budget per order
                    </p>
                    <p className="mt-0.5 text-sm text-ink-muted">
                      If a cart crosses your ceiling, Genie stops and asks before continuing.
                    </p>
                  </div>
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-ink bg-haldi font-display text-2xl font-extrabold text-ink">
                    ₹
                  </span>
                </div>
              </div>

              {/* Right Wing: The Seven Illustrated Allergen Shields */}
              <div className="rounded-[2rem] border-2 border-ink bg-ink p-5 text-alabaster sm:p-7 lg:col-span-7">
                <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-alabaster/20 pb-4">
                  <div>
                    <p className="text-xs font-bold text-haldi">Seven tracked allergens</p>
                    <h3 className="mt-1 font-display text-2xl font-extrabold tracking-[-0.02em] text-alabaster">
                      Flagged once, guarded every chat
                    </h3>
                  </div>
                  <span className="rounded-full border border-haldi/60 px-3 py-1 text-xs font-semibold text-haldi">
                    Example: No peanut listed
                  </span>
                </div>

                <ul className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {['peanut' as const, ...ALLERGENS.filter((a) => a !== 'peanut')].map(
                    (allergen) => {
                      const isExample = allergen === 'peanut';
                      return (
                        <li
                          key={allergen}
                          className={`allergen-tile flex flex-col items-center justify-between rounded-2xl border-2 p-3.5 text-center ${
                            isExample
                              ? 'col-span-2 border-haldi bg-haldi text-ink sm:flex-row sm:items-center sm:gap-4 sm:px-5 sm:text-left'
                              : 'border-alabaster/20 bg-alabaster/6 text-alabaster'
                          }`}
                        >
                          <span
                            className={`flex shrink-0 items-center justify-center rounded-full ${
                              isExample
                                ? 'h-16 w-16 border-2 border-ink bg-alabaster'
                                : 'h-15 w-15 border-2 border-ink bg-alabaster'
                            }`}
                          >
                            <AllergenArtwork
                              allergen={allergen}
                              className={isExample ? 'h-12 w-12' : 'h-11 w-11'}
                            />
                          </span>
                          <div className={isExample ? 'mt-2 sm:mt-0' : 'mt-2.5'}>
                            <p className="font-display text-sm font-bold sm:text-base">
                              {ALLERGEN_LABEL[allergen]}
                            </p>
                            {isExample && (
                              <p className="mt-1 text-xs leading-snug font-semibold text-ink/90">
                                Example: Kadai Paneer at Dosa Co 25 — no peanut listed
                              </p>
                            )}
                          </div>
                        </li>
                      );
                    },
                  )}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            ACT IV — THE SACRED PAUSE (Full-bleed Deep Kali Mirch Ink)
           ============================================================ */}
        <section
          id="confirm-gate"
          data-surface="dark"
          className="scroll-mt-16 border-b-2 border-ink bg-ink py-16 text-alabaster sm:py-24 lg:py-28"
        >
          <div className="mx-auto grid max-w-[1380px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-10">
            {/* Sculpted Interactive 4-Tier Latched Dabba */}
            <div className="flex flex-col items-center lg:col-span-5">
              <DabbaStackGraphic
                unlatched={dabbaOpen}
                className="h-auto w-full max-w-[340px] sm:max-w-[390px]"
              />
              <div className="mt-4 flex flex-col items-center gap-2 text-center">
                <button
                  type="button"
                  onClick={() => setDabbaOpen((open) => !open)}
                  aria-pressed={dabbaOpen}
                  className={dabbaOpen ? 'btn-outline-light' : 'btn-haldi'}
                >
                  <LockLatchIcon className="h-4 w-4" />
                  <span>{dabbaOpen ? 'Latch the tiffin again' : 'Preview the approval latch'}</span>
                </button>
                <p className="text-xs font-medium text-ink-soft">
                  {dabbaOpen
                    ? 'Only after your yes does an order move forward.'
                    : 'Latched by default — nothing is placed automatically.'}
                </p>
              </div>
            </div>

            {/* Ceremonial Statement */}
            <div className="space-y-6 lg:col-span-7">
              <div className="flex items-baseline gap-4">
                <span
                  aria-hidden="true"
                  className="story-drift font-display text-6xl leading-none font-extrabold tracking-[-0.05em] text-haldi sm:text-7xl"
                >
                  03
                </span>
                <span className="text-sm font-bold text-ink-soft">
                  The pause before every order
                </span>
              </div>

              <h2 className="font-display text-[clamp(2.35rem,5.4vw,4.7rem)] leading-[0.98] font-extrabold tracking-[-0.04em] text-alabaster">
                Nothing is ordered until you{' '}
                <span className="inline-block rounded-2xl bg-haldi px-3.5 py-0.5 text-ink">
                  say yes
                </span>
                .
              </h2>

              <p className="max-w-2xl text-base leading-relaxed text-ink-soft sm:text-lg">
                Talking to Genie adds dishes to your cart, never directly to a kitchen. Before any
                order is placed, Genie reads out the full rupee total and delivery address and waits
                for your clear confirmation.
              </p>

              {/* Editorial rule list — strictly factual */}
              <div className="grid grid-cols-1 gap-4 border-t border-alabaster/20 pt-6 sm:grid-cols-3">
                <div className="space-y-1">
                  <p className="font-display text-lg font-bold text-haldi">Explicit approval</p>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Confirm with one tap or say yes. Say not now and nothing moves.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-display text-lg font-bold text-haldi">Cash on delivery</p>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Every price is shown in ₹ upfront. Pay at your door when food arrives.
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="font-display text-lg font-bold text-haldi">Live order trail</p>
                  <p className="text-sm leading-relaxed text-ink-soft">
                    Follow each stage from placed to delivered, or cancel while still open.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ============================================================
            ACT V — SIGN UP / SIGN IN STUDIO (Full-bleed architectural split)
           ============================================================ */}
        <section id="join" className="scroll-mt-16 bg-alabaster">
          {children}
        </section>
      </main>

      {/* Architectural Colophon */}
      <footer className="border-t-2 border-ink bg-stone py-8 text-ink">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-4 px-4 text-sm font-medium sm:px-6 lg:px-10">
          <div className="flex items-center gap-2.5">
            <DabbaMark className="h-7 w-7" />
            <span className="font-display font-extrabold">Twiggy Genie</span>
          </div>
          <p className="text-ink-muted">{CITIES.join(' · ')} — Prices in ₹ — Cash on delivery</p>
        </div>
      </footer>
    </div>
  );
}
