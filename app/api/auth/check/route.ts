import { NextRequest, NextResponse } from 'next/server'

export async function GET(request: NextRequest) {
  const authCookie = request.cookies.get('auth')
  
  if (!authCookie) {
    return NextResponse.json({ authenticated: false })
  }

  try {
    const user = JSON.parse(authCookie.value)
    return NextResponse.json({ authenticated: true, user })
  } catch {
    return NextResponse.json({ authenticated: false })
  }
}

