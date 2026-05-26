'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Image from 'next/image';

interface User {
  id: string;
  email: string;
  username: string;
}

export default function Navbar() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await fetch('/api/auth/check-session');
        if (response.ok) {
          const data = await response.json();
          setUser(data.user);
        } else {
          router.push('/login');
        }
      } catch (error) {
        console.error('Failed to fetch user:', error);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [router]);

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
      router.push('/login');
      router.refresh();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (loading) {
    return (
      <nav className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3 shadow-sm">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gray-300 rounded animate-pulse"></div>
            <div className="w-20 h-6 bg-gray-300 rounded animate-pulse"></div>
          </div>
          <div className="w-48 h-6 bg-gray-300 rounded animate-pulse"></div>
        </div>
      </nav>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <nav 
      data-testid="global-nav"
      className="sticky top-0 z-50 bg-white border-b border-gray-200 px-4 py-3 shadow-sm"
    >
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Left Section */}
        <div className="flex items-center space-x-3">
          <Link 
            href="/" 
            className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
            data-testid="nav-home-link"
          >
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-xl">P</span>
            </div>
            <span className="text-2xl font-bold text-indigo-900">Patch</span>
          </Link>
        </div>

        {/* Right Section */}
        <div className="flex items-center space-x-6">
          <span className="text-gray-700 font-medium">
            Welcome, <span data-testid="nav-username">{user.username}</span>
          </span>
          
          <Link 
            href="/incidents"
            className="text-gray-600 hover:text-indigo-600 font-medium transition-colors"
            data-testid="nav-incidents-link"
          >
            Incidents
          </Link>
          
          <button
            onClick={handleLogout}
            className="text-gray-600 hover:text-red-600 font-medium transition-colors"
            data-testid="nav-logout-btn"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  );
}
