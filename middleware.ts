import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

// This function can be marked `async` if using `await` inside
export function middleware(_request: NextRequest) {
  // Authentication logic can be implemented here if needed
  // For now, we're just allowing access to continue the build process
  
  return NextResponse.next();
}

// See https://nextjs.org/docs/app/building-your-application/routing/middleware
export const config = {
  matcher: [
    // Add your protected routes here
    '/dashboard/:path*',
  ],
};
