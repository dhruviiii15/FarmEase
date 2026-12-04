import { Leaf, ShieldCheck, Tractor, Users, ArrowRight } from 'lucide-react';
import { Link } from '@/router';
import PageHeader from '@/components/PageHeader';
import Button from '@/components/Button';
import { IMG } from '@/data/images';

const VALUES = [
  {
    icon: Tractor,
    title: 'Shared machinery, lower overhead',
    body: 'Most seasonal machinery sits idle for months at a time. FarmEase helps owners earn from underused equipment while neighbors avoid heavy debt.',
  },
  {
    icon: ShieldCheck,
    title: 'Built on local trust',
    body: 'Clear daily pricing, verified owner profiles, and transparent rental requests take the guesswork out of borrowing heavy equipment.',
  },
  {
    icon: Users,
    title: 'Connecting farms with skilled hands',
    body: 'When planting or harvest windows tighten, farms can post seasonal jobs and reach local workers ready to step in.',
  },
];

export default function AboutPage() {
  return (
    <div className="pb-20">
      <PageHeader
        title="About FarmEase"
        subtitle="Making modern agricultural tools and trusted seasonal labor accessible to farms of every size."
      />

      <section className="container-page py-12 sm:py-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-primary-50 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-primary-700">
              <Leaf size={13} />
              Our Mission
            </span>
            <h2 className="mt-4 font-display text-3xl font-semibold text-neutral-900 sm:text-4xl">
              Practical tools for every acre and every season
            </h2>
            <p className="mt-4 leading-relaxed text-neutral-600">
              FarmEase brings together equipment owners, independent farmers, and agricultural
              workers in a single marketplace. Whether you need a combine for a week or extra hands
              for harvest, everything starts with clear terms and local connections.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/browse">
                <Button icon={<Tractor size={17} />}>Browse Equipment</Button>
              </Link>
              <Link to="/tasks">
                <Button variant="outline" icon={<ArrowRight size={17} />}>
                  Find Farming Work
                </Button>
              </Link>
            </div>
          </div>
          <div className="overflow-hidden rounded-3xl shadow-lifted">
            <img
              src={IMG.aboutField}
              alt="Sunlit agricultural farmland"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
        </div>
      </section>

      <section className="bg-primary-50/60 py-14 sm:py-20">
        <div className="container-page">
          <div className="grid gap-6 md:grid-cols-3">
            {VALUES.map((v) => (
              <div
                key={v.title}
                className="rounded-2xl border border-neutral-200 bg-white p-7 shadow-soft"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-100 text-primary-700">
                  <v.icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-xl font-semibold text-neutral-900">
                  {v.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{v.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
