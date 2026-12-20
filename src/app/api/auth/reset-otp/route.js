import { NextResponse } from 'next/server';
import { getSupabasePublic, isSupabaseConfigured } from '@/lib/supabaseAdmin';
import {
  checkRateLimit,
  getClientIp,
  hashIdentifier,
  isValidEmail,
} from '@/lib/security';

const GENERIC_SUCCESS = {
  success: true,
  message:
    'If an account exists for this email address, a 6-digit OTP has been sent. Please check your inbox and spam folder.',
};

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body?.email || '').trim().toLowerCase();

    if (!isValidEmail(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const ipKey = `otp-send-ip:${hashIdentifier(ip)}`;
    const emailKey = `otp-send-email:${hashIdentifier(email)}`;

    // Rate limit per IP (10 requests / 15 min)
    const ipLimit = checkRateLimit(ipKey, { maxRequests: 10, windowMs: 15 * 60 * 1000 });
    if (!ipLimit.allowed) {
      return NextResponse.json(
        {
          error: `Too many OTP requests from this network. Please wait ${ipLimit.retryAfterSec} seconds.`,
          retryAfter: ipLimit.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLimit.retryAfterSec) },
        }
      );
    }

    // Rate limit per email (3 requests / 15 min)
    const emailLimit = checkRateLimit(emailKey, { maxRequests: 3, windowMs: 15 * 60 * 1000 });
    if (!emailLimit.allowed) {
      return NextResponse.json(
        {
          error: `OTP limit reached for this email. Please wait ${emailLimit.retryAfterSec} seconds before trying again.`,
          retryAfter: emailLimit.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(emailLimit.retryAfterSec) },
        }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'Password reset OTP requires Supabase Auth to be configured.' },
        { status: 503 }
      );
    }

    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get('origin') ||
      'http://localhost:3000';
    const redirectTo = `${origin.replace(/\/$/, '')}/auth?mode=reset`;

    const supabase = getSupabasePublic();
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });

    // Surface rate-limit errors explicitly; hide whether email exists (prevents enumeration)
    if (error && /rate limit|too many/i.test(error.message || '')) {
      return NextResponse.json(
        { error: 'Email server rate limit reached. Please wait a minute and try again.' },
        { status: 429, headers: { 'Retry-After': '60' } }
      );
    }

    return NextResponse.json(GENERIC_SUCCESS, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: 'Unable to process password reset request right now.' },
      { status: 500 }
    );
  }
}
