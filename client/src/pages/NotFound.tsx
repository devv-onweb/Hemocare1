import React from 'react';
import { Link } from 'react-router-dom';
import { Cloud, Home } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[65vh] flex flex-col items-center justify-center text-center px-4">
      <div className="p-4 bg-sky-100 text-river-600 rounded-3xl mb-4 shadow-soft">
        <Cloud className="w-10 h-10" />
      </div>
      <h1 className="text-2xl font-heading font-bold text-ink-900 tracking-tight">404 - Page Not Found</h1>
      <p className="text-ink-600 mt-1 max-w-sm text-xs">
        The requested page does not exist or may have been relocated.
      </p>
      <Link
        to="/"
        className="mt-5 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-btn font-semibold text-white bg-sky-500 hover:bg-sky-600 shadow-soft hover-lift transition-calm text-xs"
      >
        <Home className="w-3.5 h-3.5" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
};

export default NotFound;
