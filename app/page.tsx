"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Main page that redirects to the agent chat page
 */
export default function HomePage() {
  const router = useRouter();

  useEffect(() => {
    // Redirect to the agent chat page
    router.replace("/agent/chat");
  }, [router]);

  // Return a loading state to prevent hydration mismatch
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-950">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-500 mx-auto mb-4"></div>
        <p className="text-gray-400">Loading...</p>
      </div>
    </div>
  );
}
