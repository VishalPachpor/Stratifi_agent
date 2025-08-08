import React, { useEffect } from 'react';
import Link from 'next/link';
import {
  Home,
  BarChart3,
  Bot,
  PieChart,
  Briefcase,
  Wallet,
  TrendingUp,
  Settings,
  HelpCircle,
  MessageSquare,
  Zap,
  X
} from 'lucide-react';
import { usePathname } from 'next/navigation';
import { useIsMobile } from '@/hooks/use-mobile';
import Image from 'next/image';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  // Get current pathname to highlight active link
  const pathname = usePathname();
  const isMobile = useIsMobile();

  // Helper to check if a path is active
  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === path;
    }
    return pathname.startsWith(path);
  };

  // Close sidebar on route change when on mobile
  useEffect(() => {
    if (isMobile && isOpen && onClose) {
      onClose();
    }
  }, [pathname, isMobile, isOpen, onClose]);

  return (
    <aside
      className={`fixed inset-y-0 left-0 z-30 w-64 bg-gray-950 text-white transform transition-transform duration-300 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'} border-r border-gray-800 overflow-hidden`}
    >
      <div className="flex flex-col h-full">
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-800 flex justify-between items-center">
          <div>

            <Link href="/" className="text-xl font-normal text-white">
              <div className="flex items-center">
                <Image src="/logo.png" alt="StratiFi" width={32} height={32} />
                <div className="flex items-center ml-2">
                  <span className="text-white bg-clip-text">StratiFi</span>
                </div>
              </div>
            </Link>
          </div>

          {/* Close button - mobile only */}
          {isMobile && (
            <button
              onClick={onClose}
              className="lg:hidden text-gray-400 hover:text-white p-1"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
          )}
        </div>

        {/* Main Navigation - Scrollable area */}
        <div className="flex-1 overflow-y-auto py-2 px-3 touch-pan-y">
          <div className="mb-4">
            <p className="text-xs text-gray-500 font-medium mb-2 px-2">OVERVIEW</p>
            <ul className="space-y-1">
              <li>
                <Link
                  href="/agent/chat"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/agent/chat') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <MessageSquare size={18} className={`mr-3 ${isActive('/agent/chat') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span> Chat</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/portfolio"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/portfolio') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <Briefcase size={18} className={`mr-3 ${isActive('/portfolio') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span>Portfolio</span>
                </Link>
              </li>
            </ul>
          </div>

          <div className="mb-4">
            <p className="text-xs text-gray-500 font-medium mb-2 px-2">FEATURES </p>
            <ul className="space-y-1">
            <li>
                <Link
                  href="/agent"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/agent') && !isActive('/agent/chat') && !isActive('/agent/configure') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <Bot size={18} className={`mr-3 ${isActive('/agent') && !isActive('/agent/chat') && !isActive('/agent/configure') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span>Agents</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/research/intelligence"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/research/intelligence') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <BarChart3 size={18} className={`mr-3 ${isActive('/research/intelligence') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span>Intelligence</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/research/recommendations"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/research/recommendations') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <TrendingUp size={18} className={`mr-3 ${isActive('/research/recommendations') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span>Recommendations</span>
                </Link>
              </li>
              <li>
                <Link
                  href="/research/risk-assessment"
                  className={`flex items-center px-2 py-2 text-sm rounded-lg transition-colors ${isActive('/research/risk-assessment') ? 'bg-purple-900/30 text-white font-medium border-l-2 border-purple-500' : 'text-gray-300 hover:bg-gray-800'}`}
                >
                  <PieChart size={18} className={`mr-3 ${isActive('/research/risk-assessment') ? 'text-purple-400' : 'text-gray-400'}`} />
                  <span>Risk Assessment</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Navigation */}
        <div className="p-4 border-t border-gray-800">
          <ul className="space-y-1">
            <li>
              <Link href="/agent/configure" className="flex items-center px-2 py-2 text-sm text-gray-300 rounded-lg hover:bg-gray-800">
                <Settings size={18} className="text-gray-400 mr-3" />
                <span>Configure</span>
              </Link>
            </li>
            <li>
              <Link href="/settings" className="flex items-center px-2 py-2 text-sm text-gray-300 rounded-lg hover:bg-gray-800">
                <Settings size={18} className="text-gray-400 mr-3" />
                <span>Settings</span>
              </Link>
            </li>
          </ul>

          {/* Footer Links */}
          <div className="flex justify-center mt-4 space-x-4">
            <Link href="/privacy" className="text-xs text-gray-500 hover:text-gray-300">
              Privacy
            </Link>
            <Link href="/terms" className="text-xs text-gray-500 hover:text-gray-300">
              Terms
            </Link>
          </div>

          {/* Brand Footer */}
          <div className="mt-3 text-center">
            <p className="text-xs text-gray-500"> 2025 © StratiFi</p> 
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
