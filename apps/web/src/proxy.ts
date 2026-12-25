import { NextResponse, type NextRequest } from 'next/server';

/** ส่ง /api ต่อไปยัง Express เบราว์เซอร์จึงเห็นเป็นเว็บเดียวกัน คุกกี้ใช้ได้โดยไม่ต้องเปิด CORS */
export function proxy(req: NextRequest) {
  return NextResponse.rewrite(new URL(req.nextUrl.pathname + req.nextUrl.search, process.env.API_URL ?? 'http://localhost:4000'));
}

export const config = { matcher: '/api/:path*' };
