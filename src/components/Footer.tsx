import { Mail, MapPin, Phone, Leaf, Facebook, Twitter, Instagram, Youtube } from 'lucide-react';
import { Link } from '@/router';

const QUICK_LINKS = [
  { label: 'Browse Tools', to: '/browse' },
  { label: 'Find Work', to: '/tasks' },
  { label: 'About Us', to: '/about' },
  { label: 'Login', to: '/login' },
  { label: 'Create Account', to: '/register' },
];

const CATEGORY_LINKS = [
  { label: 'Tractors', to: '/browse?category=Tractors' },
  { label: 'Harvesters', to: '/browse?category=Harvesters' },
  { label: 'Seed Drills', to: '/browse?category=Seed+Drills' },
  { label: 'Cultivators', to: '/browse?category=Cultivators' },
  { label: 'Irrigation Equipment', to: '/browse?category=Irrigation' },
  { label: 'Farm Hand Jobs', to: '/tasks' },
];

export default function Footer() {
  return (
    <footer className="bg-primary-950 pb-16 text-primary-100 md:pb-0">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="mb-4 inline-flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white">
              <Leaf size={20} strokeWidth={2.2} />
            </span>
            <span className="font-display text-xl font-semibold text-white">
              Farm<span className="text-secondary-200">Ease</span>
            </span>
          </div>
          <p className="text-sm leading-relaxed text-primary-200">
            Connecting farmers with the equipment and hands they need — so every season reaches
            its full potential.
          </p>
          <div className="mt-5 flex gap-3">
            {[
              { icon: Facebook, label: 'FarmEase on Facebook' },
              { icon: Twitter, label: 'FarmEase on Twitter' },
              { icon: Instagram, label: 'FarmEase on Instagram' },
              { icon: Youtube, label: 'FarmEase on YouTube' },
            ].map(({ icon: Icon, label }) => (
              <a
                key={label}
                href="#/"
                onClick={(e) => e.preventDefault()}
                aria-label={label}
                className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/5 text-primary-100 transition-colors hover:bg-secondary-500 hover:text-white"
              >
                <Icon size={16} />
              </a>
            ))}
          </div>
        </div>

        <nav aria-label="Quick links">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Quick Links</h3>
          <ul className="space-y-2.5">
            {QUICK_LINKS.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="text-sm text-primary-200 transition-colors hover:text-white">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-label="Popular categories">
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Popular Categories</h3>
          <ul className="space-y-2.5">
            {CATEGORY_LINKS.map((c) => (
              <li key={c.label}>
                <Link to={c.to} className="text-sm text-primary-200 transition-colors hover:text-white">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div>
          <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-white">Contact</h3>
          <ul className="space-y-3 text-sm text-primary-200">
            <li className="flex items-start gap-2.5">
              <MapPin size={16} className="mt-0.5 shrink-0 text-secondary-300" />
              <span>1200 Harvest Lane, Suite 40<br />Springfield, IL 62701</span>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone size={16} className="shrink-0 text-secondary-300" />
              <a href="tel:+18005550100" className="hover:text-white">+1 (800) 555-0100</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Mail size={16} className="shrink-0 text-secondary-300" />
              <a href="mailto:hello@farmease.example" className="hover:text-white">hello@farmease.example</a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-primary-300 sm:flex-row">
          <p>© 2026 FarmEase. All rights reserved.</p>
          <p>Demonstration product — equipment listings and testimonials are sample content.</p>
        </div>
      </div>
    </footer>
  );
}
