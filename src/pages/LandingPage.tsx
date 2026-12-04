import {
  ArrowRight,
  Tractor,
  Briefcase,
  ClipboardList,
  CreditCard,
  ShieldCheck,
  Users,
  Leaf,
  Star,
  StarHalf,
  Quote,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Link } from '@/router';
import Button from '@/components/Button';
import EquipmentCard from '@/components/EquipmentCard';
import TaskCard from '@/components/TaskCard';
import { IMG, OWNER_AVATARS } from '@/data/images';
import { useApp } from '@/context/AppContext';

const HOW_IT_WORKS = [
  {
    icon: ClipboardList,
    title: 'List or search',
    body: 'Owners list idle equipment in minutes. Farmers browse by category, price and location.',
  },
  {
    icon: CreditCard,
    title: 'Book with confidence',
    body: 'Request a rental, get owner approval and pay securely — no haggling, no hidden fees.',
  },
  {
    icon: Tractor,
    title: 'Get to work',
    body: 'Pick up the equipment, finish the job on time and leave a review for the community.',
  },
];

const BENEFITS = [
  {
    icon: Tractor,
    title: 'Own less, harvest more',
    body: 'Rent a combine for three days instead of financing one for a decade. Cut capital costs by up to 70%.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified owners & secure terms',
    body: 'Every owner is identity-checked and every rental is covered by clear, written terms.',
  },
  {
    icon: Users,
    title: 'A crew when you need one',
    body: 'Post harvest, planting or maintenance work and hear from available local workers the same day.',
  },
  {
    icon: Leaf,
    title: 'Better for the land',
    body: 'Shared machinery means fewer idle machines, less waste and more efficient use of every acre.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'I rented a seed drill for one week instead of buying one outright. It paid for itself before I even finished the back field.',
    name: 'Ray Kowalski',
    role: 'Grain farmer, Springfield IL',
    avatar: OWNER_AVATARS[0],
  },
  {
    quote:
      'Listing my tractor took five minutes. By the end of the month it had covered its storage costs twice over.',
    name: 'Marla Jensen',
    role: 'Equipment owner, Ames IA',
    avatar: OWNER_AVATARS[1],
  },
  {
    quote:
      'We posted a harvest crew request and had four qualified workers reply the same afternoon. That never used to happen.',
    name: 'Helen Marsh',
    role: 'Orchard manager, Yakima WA',
    avatar: OWNER_AVATARS[2],
  },
];

function Stars() {
  return (
    <div className="flex gap-0.5 text-amber-400" aria-label="5 out of 5 stars">
      {Array.from({ length: 4 }).map((_, i) => (
        <Star key={i} size={15} className="fill-current" />
      ))}
      <StarHalf size={15} className="fill-current" />
    </div>
  );
}

export default function LandingPage() {
  const { equipment, tasks, dataLoading, dataError } = useApp();
  const flaggedPopular = equipment.filter((e) => e.popular);
  const popular = (flaggedPopular.length > 0 ? flaggedPopular : equipment).slice(0, 4);
  const recentTasks = tasks.slice(0, 3);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary-950">
        <img
          src={IMG.hero}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover opacity-40"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-primary-950/95 via-primary-950/70 to-primary-950/30" />
        <div className="container-page relative flex min-h-[560px] items-center py-20 sm:min-h-[620px]">
          <div className="max-w-2xl">
            <span className="animate-fade-up inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-secondary-200 backdrop-blur">
              <Leaf size={13} />
              Equipment rental & farm work marketplace
            </span>
            <h1
              className="animate-fade-up mt-6 font-display text-4xl font-semibold text-white sm:text-5xl lg:text-6xl"
              style={{ animationDelay: '80ms' }}
            >
              Smart Farming Starts with FarmEase
            </h1>
            <p
              className="animate-fade-up mt-5 max-w-xl text-base leading-relaxed text-primary-100 sm:text-lg"
              style={{ animationDelay: '160ms' }}
            >
              Rent tractors, harvesters and tools from verified owners nearby — and find
              experienced agricultural workers when the season demands extra hands. Less
              paperwork, more farming.
            </p>
            <div className="animate-fade-up mt-8 flex flex-col gap-3 sm:flex-row" style={{ animationDelay: '240ms' }}>
              <Link to="/browse">
                <span className="sr-only">Explore Equipment</span>
                <span className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary-500 px-6 py-3.5 text-base font-semibold text-white shadow-lifted transition-all hover:-translate-y-0.5 hover:bg-primary-400 sm:w-auto">
                  <Tractor size={18} />
                  Explore Equipment
                </span>
              </Link>
              <Link to="/tasks">
                <span className="sr-only">Find Farming Work</span>
                <span className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 px-6 py-3.5 text-base font-semibold text-white ring-1 ring-white/30 backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white/20 sm:w-auto">
                  <Briefcase size={18} />
                  Find Farming Work
                </span>
              </Link>
            </div>
            <dl className="mt-12 flex flex-wrap gap-8 sm:gap-12" style={{ animationDelay: '320ms' }}>
              {[
                ['2,400+', 'machines listed'],
                ['15,000+', 'farmers & workers'],
                ['98%', 'rentals rated 4★ or higher'],
              ].map(([value, label]) => (
                <div key={label}>
                  <dt className="sr-only">{label}</dt>
                  <dd className="font-display text-2xl font-semibold text-white sm:text-3xl">{value}</dd>
                  <dd className="mt-0.5 text-sm text-primary-200">{label}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* Popular equipment */}
      <section className="py-16 sm:py-24" aria-labelledby="popular-heading">
        <div className="container-page">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-secondary-600">Most rented this season</p>
              <h2 id="popular-heading" className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">
                Popular Agricultural Equipment
              </h2>
            </div>
            <Link
              to="/browse"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 transition-colors hover:text-primary-800"
            >
              View all equipment
              <ArrowRight size={16} />
            </Link>
          </div>
          {dataLoading && equipment.length === 0 ? (
            <div className="flex items-center gap-2 py-8 text-sm text-neutral-500">
              <Loader2 size={16} className="animate-spin" /> Loading equipment…
            </div>
          ) : popular.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-5 py-6 text-sm text-neutral-600">
              <AlertCircle size={16} className="shrink-0 text-amber-600" />
              <span>{dataError || 'No equipment listings available yet.'}</span>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
              {popular.map((e) => (
                <EquipmentCard key={e.id} equipment={e} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Recent jobs */}
      <section className="bg-primary-50/60 py-16 sm:py-24" aria-labelledby="jobs-heading">
        <div className="container-page">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-secondary-600">Fresh opportunities</p>
              <h2 id="jobs-heading" className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">
                Recently Posted Farming Jobs
              </h2>
            </div>
            <Link
              to="/tasks"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-700 transition-colors hover:text-primary-800"
            >
              View all jobs
              <ArrowRight size={16} />
            </Link>
          </div>
          {dataLoading && tasks.length === 0 ? (
            <div className="flex items-center gap-2 py-8 text-sm text-neutral-500">
              <Loader2 size={16} className="animate-spin" /> Loading farming jobs…
            </div>
          ) : recentTasks.length === 0 ? (
            <div className="flex items-center gap-2 rounded-2xl border border-neutral-200 bg-white px-5 py-6 text-sm text-neutral-600">
              <AlertCircle size={16} className="shrink-0 text-amber-600" />
              <span>{dataError || 'No farming jobs posted yet.'}</span>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {recentTasks.map((t) => (
                <TaskCard key={t.id} task={t} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="py-16 sm:py-24" aria-labelledby="how-heading">
        <div className="container-page">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-secondary-600">Simple by design</p>
            <h2 id="how-heading" className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">
              How FarmEase Works
            </h2>
            <p className="mt-4 text-neutral-600">
              Three steps stand between you and the equipment or the crew you need.
            </p>
          </div>
          <ol className="relative grid gap-8 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, i) => (
              <li
                key={step.title}
                className="relative rounded-2xl border border-neutral-200 bg-white p-8 shadow-soft"
              >
                <span className="absolute -top-4 left-8 flex h-9 w-9 items-center justify-center rounded-xl bg-primary-700 font-display text-sm font-semibold text-white">
                  {i + 1}
                </span>
                <step.icon size={28} className="mt-3 text-secondary-600" strokeWidth={1.8} />
                <h3 className="mt-4 font-display text-xl font-semibold text-neutral-900">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Benefits with image */}
      <section className="bg-earth-100/60 py-16 sm:py-24" aria-labelledby="benefits-heading">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <div className="relative order-2 lg:order-1">
            <img
              src={IMG.workersTeam}
              alt="Farm workers harvesting crops with machinery in a sunny field"
              loading="lazy"
              className="aspect-[4/3] w-full rounded-3xl object-cover shadow-lifted"
            />
            <div className="absolute -bottom-6 -right-2 hidden rounded-2xl bg-white p-5 shadow-lifted sm:block lg:-right-6">
              <p className="font-display text-3xl font-semibold text-primary-700">70%</p>
              <p className="mt-1 max-w-[140px] text-xs leading-relaxed text-neutral-500">
                average savings versus owning equipment outright
              </p>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <p className="text-sm font-semibold uppercase tracking-wider text-secondary-600">Why FarmEase</p>
            <h2 id="benefits-heading" className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">
              Built for the realities of farm life
            </h2>
            <ul className="mt-8 space-y-6">
              {BENEFITS.map((b) => (
                <li key={b.title} className="flex gap-4">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                    <b.icon size={20} strokeWidth={1.9} />
                  </span>
                  <div>
                    <h3 className="font-semibold text-neutral-900">{b.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-neutral-600">{b.body}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-16 sm:py-24" aria-labelledby="testimonials-heading">
        <div className="container-page">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <p className="text-sm font-semibold uppercase tracking-wider text-secondary-600">From the field</p>
            <h2 id="testimonials-heading" className="mt-2 text-3xl font-semibold text-neutral-900 sm:text-4xl">
              What Farmers Are Saying
            </h2>
            <p className="mt-3 text-sm text-neutral-500">
              Sample testimonials shown for demonstration purposes.
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((t) => (
              <figure
                key={t.name}
                className="flex h-full flex-col rounded-2xl border border-neutral-200 bg-white p-7 shadow-soft"
              >
                <Quote size={24} className="text-secondary-300" aria-hidden="true" />
                <Stars />
                <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-neutral-700">
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3 border-t border-neutral-100 pt-5">
                  <img src={t.avatar} alt="" className="h-11 w-11 rounded-full object-cover" loading="lazy" />
                  <div>
                    <p className="text-sm font-semibold text-neutral-900">{t.name}</p>
                    <p className="text-xs text-neutral-500">{t.role}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* CTA band */}
      <section className="pb-20 sm:pb-24" aria-label="Get started">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-primary-800 px-6 py-14 text-center sm:px-12 sm:py-16">
            <img
              src={IMG.tillage}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-15"
            />
            <div className="relative">
              <h2 className="mx-auto max-w-2xl font-display text-3xl font-semibold text-white sm:text-4xl">
                Ready to make this your most efficient season yet?
              </h2>
              <p className="mx-auto mt-4 max-w-xl text-primary-100">
                Join thousands of farmers and equipment owners already trading time, tools and
                trust on FarmEase.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link to="/register">
                  <Button size="lg" variant="secondary" className="w-full sm:w-auto">
                    Create Free Account
                  </Button>
                </Link>
                <Link to="/browse">
                  <Button size="lg" variant="outline" className="w-full border-white/40 text-white hover:bg-white/10 sm:w-auto">
                    Browse Equipment
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
