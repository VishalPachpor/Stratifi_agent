import React, { useState } from "react";
import { Search, Bell, Wallet, X, Menu, LogOut } from "lucide-react";
import { usePrivy } from "@privy-io/react-auth";
import { useIsMobile } from "@/hooks/use-mobile";
import Image from "next/image";
import Link from "next/link";

interface HeaderProps {
  toggleSidebar: () => void;
}

const Header: React.FC<HeaderProps> = ({ toggleSidebar }) => {
  const { login, authenticated, user, logout } = usePrivy();
  const isMobile = useIsMobile();
  const [showMobileSearch, setShowMobileSearch] = useState(false);

  return (
    <header className="bg-gray-950 border-b border-gray-800 py-3 px-4 md:px-6 flex items-center justify-between shadow-lg relative z-20">
      {/* Mobile search overlay */}
      {showMobileSearch && (
        <div className="absolute inset-0 bg-gray-950 z-30 p-3 flex items-center">
          <div className="flex-1 relative">
            <Search className="absolute left-3 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search..."
              className="bg-gray-900 text-gray-200 border border-gray-800 pl-10 pr-4 py-2 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              autoFocus
            />
          </div>
          <button
            onClick={() => setShowMobileSearch(false)}
            className="ml-2 p-2 text-gray-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Left side - Menu and Logo */}
      <div className="flex items-center">
        {/* Mobile menu button */}
        <button
          onClick={toggleSidebar}
          className="lg:hidden text-gray-400 hover:text-white mr-3"
          aria-label="Toggle menu"
        >
          {/* <Menu size={22} /> */}
        </button>

        {/* Logo - always shown */}
        <Link
          href="/"
          className="text-xl font-normal text-white block md:hidden"
        >
          <div className="flex items-center">
            <Image src="/logo.png" alt="StratiFi" width={32} height={32} />
            <div className="flex items-center ml-2">
              <span className="text-white bg-clip-text">StratiFi</span>
            </div>
          </div>
        </Link>
      </div>

      {/* Search bar - hidden on mobile */}
      <div className="hidden md:flex items-center relative flex-1 max-w-xl mx-6">
        <Search className="absolute left-3 text-gray-400" size={18} />
        <input
          type="text"
          placeholder="Search assets, portfolios, transactions..."
          className="bg-gray-900 text-gray-200 border border-gray-800 pl-10 pr-4 py-1.5 rounded-lg w-full focus:outline-none focus:ring-2 focus:ring-stratifi-primary focus:border-transparent text-sm theme-glow-hover"
        />
      </div>

      {/* Right side actions */}
      <div className="flex items-center space-x-3 md:space-x-5">
        {/* Mobile search button */}
        <button
          className="md:hidden text-gray-300 hover:text-white bg-gray-900 p-2 rounded-lg border border-gray-800"
          onClick={() => setShowMobileSearch(true)}
          aria-label="Search"
        >
          <Search size={18} />
        </button>

        {/* Language selector - hidden on mobile */}
        {/* <div className="hidden md:flex items-center text-gray-300 text-sm bg-gray-900 px-3 py-1.5 rounded-lg border border-gray-800">
          <span className="mr-1">EN</span>
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div> */}

        {/* Notifications */}
        <button className="text-gray-300 hover:text-white relative bg-gray-900 p-2 rounded-lg border border-gray-800">
          <Bell size={isMobile ? 18 : 20} />
          <span className="absolute -top-1 -right-1 bg-purple-600 text-white text-xs w-4 h-4 flex items-center justify-center rounded-full">
            3
          </span>
        </button>

        {/* Privy Wallet Login Button */}
        {!authenticated ? (
          <button
            onClick={login}
            className="flex items-center space-x-1 md:space-x-2 theme-button-primary px-3 md:px-4 py-2 text-sm theme-mobile-safe"
          >
            <Wallet size={isMobile ? 16 : 18} />
            <span className="hidden xs:inline">Connect</span>
          </button>
        ) : (
          <div className="flex items-center bg-gray-900 border border-purple-700 rounded-lg text-white">
            <div className="flex items-center px-2 md:px-3 py-1.5 md:py-2">
              <Wallet size={isMobile ? 16 : 18} className="text-purple-500" />
              <span className="text-xs md:text-sm font-medium truncate max-w-[60px] md:max-w-[120px] ml-2">
                {user?.wallet?.address
                  ? `${user.wallet.address.slice(
                      0,
                      4
                    )}...${user.wallet.address.slice(-4)}`
                  : "Wallet"}
              </span>
            </div>
            <div className="h-6 w-px bg-gray-700"></div>
            <button
              onClick={logout}
              className="text-gray-300 hover:text-white p-2"
            >
              <LogOut size={isMobile ? 16 : 18} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
