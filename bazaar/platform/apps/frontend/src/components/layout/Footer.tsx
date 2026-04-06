import Link from 'next/link';
import { Sparkles } from 'lucide-react';

const LINKS = {
  Shop: [
    ['Electronics', '/category/electronics'],
    ['Fashion', '/category/fashion'],
    ['Home & Living', '/category/home-living'],
    ['Books', '/category/books-media'],
    ['Sports', '/category/sports-fitness'],
  ],
  Account: [
    ['My Orders', '/orders'],
    ['My Profile', '/profile'],
    ['My Wallet', '/wallet'],
    ['Wishlist', '/wishlist'],
    ['Become a Seller', '/auth/register?role=SELLER'],
  ],
  Help: [
    ['Contact Us', '#'],
    ['Return Policy', '#'],
    ['Track Order', '/orders'],
    ['FAQ', '#'],
    ['Report Issue', '#'],
  ],
};

const SOCIAL = [
  { icon: '📘', href: '#', label: 'Facebook' },
  { icon: '📸', href: '#', label: 'Instagram' },
  { icon: '🐦', href: '#', label: 'Twitter' },
  { icon: '▶️', href: '#', label: 'YouTube' },
];

export default function Footer() {
  return (
    <footer className="bg-surface-900 text-surface-300">
      {/* Main footer */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-12">
          {/* Brand col */}
          <div className="col-span-2">
            <Link href="/" className="flex items-center gap-2 mb-4 group w-fit">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: 'linear-gradient(135deg, #f95013, #ff7133)' }}>
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-display font-bold text-white">bazaar</span>
            </Link>
            <p className="text-sm text-surface-400 leading-relaxed mb-6 max-w-xs">
              India's fastest growing marketplace. Shop from millions of products with the best prices, fastest delivery, and easiest returns.
            </p>
            <div className="flex gap-3">
              {SOCIAL.map(s => (
                <a key={s.label} href={s.href} aria-label={s.label}
                  className="w-9 h-9 bg-surface-800 hover:bg-brand-500 rounded-xl flex items-center justify-center text-sm transition-all hover:-translate-y-0.5">
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Link columns */}
          {Object.entries(LINKS).map(([title, links]) => (
            <div key={title}>
              <h4 className="text-white font-display font-bold text-sm mb-4 uppercase tracking-wider">{title}</h4>
              <ul className="space-y-3">
                {links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href} className="text-sm text-surface-400 hover:text-white transition-colors hover:translate-x-0.5 inline-flex">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Support strip */}
        <div className="bg-surface-800 rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-4 mb-12">
          <div className="text-center md:text-left">
            <p className="text-white font-bold text-sm">24/7 Customer Support</p>
            <p className="text-surface-400 text-xs">Our team is always ready to help you</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 text-center">
            <div>
              <p className="text-xs text-surface-500">Phone</p>
              <p className="text-white font-bold">1800-123-4567</p>
            </div>
            <div className="hidden sm:block w-px bg-surface-700" />
            <div>
              <p className="text-xs text-surface-500">Email</p>
              <p className="text-white font-bold">support@bazaar.in</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-surface-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-surface-500">
          <p>© 2024 Bazaar Technologies Pvt. Ltd. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {['Privacy Policy', 'Terms of Service', 'Cookie Policy'].map(t => (
              <a key={t} href="#" className="hover:text-white transition-colors">{t}</a>
            ))}
          </div>
          <p className="flex items-center gap-1">Made with ❤️ in India 🇮🇳</p>
        </div>
      </div>
    </footer>
  );
}
