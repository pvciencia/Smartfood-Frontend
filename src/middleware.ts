import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const token = request.cookies.get('auth-token')?.value
  const { pathname } = request.nextUrl

  // Ignore static assets, next internal routes, and api routes
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Public routes (Auth & Public Digital Menu)
  const isPublicRoute = pathname.startsWith('/auth') || pathname.startsWith('/carta')

  // If user has no token and tries to access any protected route or root
  if (!token && !isPublicRoute) {
    const loginUrl = new URL('/auth/login', request.url)
    return NextResponse.redirect(loginUrl)
  }

  // If user is already logged in and tries to access /auth/login
  if (token && pathname.startsWith('/auth')) {
    const tablesUrl = new URL('/dashboard/tables', request.url)
    return NextResponse.redirect(tablesUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
}
