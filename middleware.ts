import { NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

/**
 * Next.js Middleware - Runs on every request before the page handler.
 *
 * This middleware performs two critical functions for Coveo SSR:
 * 1. Sets the 'x-href' header with the complete request URL
 * 2. Creates/maintains the 'coveo_visitorId' cookie for analytics tracking
 *
 * EXECUTION ORDER:
 * Request → Middleware → Page Handler → Response
 *
 * WHY THIS IS NEEDED:
 * - Next.js server components don't have direct access to the full request URL
 * - The visitor ID must be consistent across all requests for proper analytics
 * - These values are consumed by NextJsNavigatorContext in lib/navigator-context-provider.ts
 *
 * @param request - The incoming Next.js request object
 * @returns Modified response with headers and cookies set
 */
export default function middleware(request: NextRequest) {
  // Create the response object that will be returned
  // NextResponse.next() continues to the next middleware or page handler
  const response = NextResponse.next();

  /**
   * STEP 1: Set the 'x-href' header with the complete request URL.
   *
   * ⚠️ CRITICAL: This header is read by NextJsNavigatorContext.location
   *
   * Why use a custom header instead of Next.js built-ins?
   * - usePathname() only works in client components, not server components
   * - usePathname() doesn't include query parameters or the full URL
   * - Server components need the complete URL for Coveo analytics context
   *
   * The x-href header contains the full URL including:
   * - Protocol: https://
   * - Domain: sports.barca.group
   * - Path: /paddleboards
   * - Query parameters: ?brand=Aqua&price=100-500
   *
   * Example: "https://sports.barca.group/paddleboards?brand=Aqua"
   */
  response.headers.set("x-href", request.nextUrl.href);

  /**
   * STEP 2: Create or maintain the visitor ID cookie.
   *
   * ⚠️ CRITICAL: The cookie name MUST be exactly 'coveo_visitorId'
   *
   * The visitor ID is used by Coveo for:
   * - Tracking user sessions across page views
   * - Personalizing recommendations based on user history
   * - Analytics reporting (unique visitors, returning visitors)
   * - A/B testing and experimentation
   *
   * Cookie lifecycle:
   * - First visit: Generate new UUID v4 and set cookie (1-year expiry)
   * - Subsequent visits: Cookie already exists, no action needed
   * - After 1 year: Cookie expires, new ID generated on next visit
   */
  const visitorIdCookie = request.cookies.get("coveo_visitorId");

  if (!visitorIdCookie) {
    // Generate a new visitor ID using UUID v4
    // Example: "550e8400-e29b-41d4-a716-446655440000"
    const visitorId = uuidv4();
    
    // Set expiration to 1 year from now
    const expirationDate = new Date();
    expirationDate.setFullYear(expirationDate.getFullYear() + 1);

    /**
     * Set the visitor ID cookie with specific options:
     *
     * - name: "coveo_visitorId" - MUST match what NextJsNavigatorContext expects
     * - value: UUID v4 string
     * - expires: 1 year from now (persistent across sessions)
     * - path: "/" - Available on all routes
     * - httpOnly: false - Accessible to client-side JavaScript (needed for Coveo SDK)
     * - sameSite: "lax" - Sent on same-site requests and top-level navigation
     *
     * Note: httpOnly is false because Coveo's client-side SDK may need to read it.
     * This is safe because the visitor ID is not sensitive data.
     */
    response.cookies.set({
      name: "coveo_visitorId",
      value: visitorId,
      expires: expirationDate,
      path: "/",
      httpOnly: false,  // Allow client-side access for Coveo SDK
      sameSite: "lax",  // Balance between security and functionality
    });
  }

  // Return the modified response with headers and cookies set
  return response;
}
