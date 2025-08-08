import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';
import {
    Home,
    BarChart3,
    Bot,
    Briefcase,
    Settings
} from 'lucide-react';

const MobileNav = () => {
    const pathname = usePathname();

    const isActive = (path: string) => {
        if (path === '/') {
            return pathname === path;
        }
        return pathname.startsWith(path);
    };

    const navItems = [
        {
            label: 'Home',
            href: '/',
            icon: Home,
        },
        {
            label: 'Portfolio',
            href: '/portfolio',
            icon: Briefcase,
        },
        {
            label: 'Research',
            href: '/research',
            icon: BarChart3,
        },
        {
            label: 'Agent',
            href: '/agent',
            icon: Bot,
        },
        {
            label: 'Settings',
            href: '/settings',
            icon: Settings,
        },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 z-40 bg-gray-950 border-t border-gray-800 pb-safe-bottom lg:hidden">
            <div className="flex items-center justify-around">
                {navItems.map((item) => {
                    const active = isActive(item.href);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            className={cn(
                                'flex flex-col items-center py-2 px-3 mobile-touch-target',
                                active ? 'text-purple-400' : 'text-gray-400'
                            )}
                        >
                            <item.icon
                                size={22}
                                className={cn(
                                    active && "text-purple-400"
                                )}
                            />
                            <span className="text-2xs mt-1 font-medium">
                                {item.label}
                            </span>
                        </Link>
                    );
                })}
            </div>
        </nav>
    );
};

export { MobileNav }; 