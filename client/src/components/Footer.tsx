import React from 'react';
import Logo from './Logo.js';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-white/60 border-t border-sky-100/60 py-6 mt-12 text-center text-xs text-ink-600">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
        <Logo size={28} />
        <p className="text-slate-500 font-medium">© 2026 Hemocare Management System. All rights reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;
