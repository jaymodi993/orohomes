import { NextResponse } from 'next/server';
import { getSupabasePublic, isSupabaseConfigured } from '@/lib/supabaseAdmin';
import {
  clearAttempts,
  getClientIp,
  hashIdentifier,
  isLockedOut,
  isValidEmail,
  recordFailedAttempt,
} from '@/lib/security';

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body?.email || '').trim().toLowerCase();
    const token = String(body?.token || '').replace(/\D/g, '').trim();

    if (!isValidEmail(email) || token.length < 6 || token.length > 8) {
      return NextResponse.json(
        { error: 'Enter a valid email and 6-digit numeric OTP code.' },
        { status: 400 }
      );
    }

    const ip = getClientIp(request);
    const lockKey = `otp-verify:${hashIdentifier(email)}`;
    const ipLockKey = `otp-verify-ip:${hashIdentifier(ip)}`;

    // Enforce 15-minute lockout after repeated brute-force guesses
    const emailLock = isLockedOut(lockKey);
    if (emailLock.locked) {
      return NextResponse.json(
        {
          error: `Too many invalid OTP attempts. Account recovery locked for ${Math.ceil(
            emailLock.retryAfterSec / 60
          )} minute(s).`,
          locked: true,
          retryAfter: emailLock.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(emailLock.retryAfterSec) },
        }
      );
    }

    const ipLock = isLockedOut(ipLockKey);
    if (ipLock.locked) {
      return NextResponse.json(
        {
          error: `Too many failed attempts from this network. Please retry in ${Math.ceil(
            ipLock.retryAfterSec / 60
          )} minute(s).`,
          locked: true,
          retryAfter: ipLock.retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(ipLock.retryAfterSec) },
        }
      );
    }

    if (!isSupabaseConfigured()) {
      return NextResponse.json(
        { error: 'OTP verification requires Supabase Auth.' },
        { status: 503 }
      );
    }

    const supabase = getSupabasePublic();
    const { data, error } = await supabase.auth.verifyOtp({
      email,
      token,
      type: 'recovery',
    });

    if (error || !data?.session) {
      const failEmail = recordFailedAttempt(lockKey, {
        maxAttempts: 5,
        windowMs: 15 * 60 * 1000,
        lockoutMs: 15 * 60 * 1000,
      });
      recordFailedAttempt(ipLockKey, {
        maxAttempts: 12,
        windowMs: 15 * 60 * 1000,
        lockoutMs: 15 * 60 * 1000,
      });

      if (failEmail.locked) {
        return NextResponse.json(
          {
            error:
              'Maximum invalid OTP attempts reached. Recovery is locked for 15 minutes for your security.',
            locked: true,
            retryAfter: failEmail.retryAfterSec,
          },
          {
            status: 429,
            headers: { 'Retry-After': String(failEmail.retryAfterSec) },
          }
        );
      }

      return NextResponse.json(
        {
          error: `Invalid or expired OTP code. ${failEmail.attemptsLeft} attempt${
            failEmail.attemptsLeft === 1 ? '' : 's'
          } remaining before temporary lockout.`,
          attemptsLeft: failEmail.attemptsLeft,
        },
        { status: 401 }
      );
    }

    // Clear failed attempts on valid single-use OTP verification
    clearAttempts(lockKey);
    clearAttempts(ipLockKey);

    return NextResponse.json(
      {
        success: true,
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token,
        },
      },
      {
        status: 200,
        headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' },
      }
    );
  } catch {
    return NextResponse.json(
      { error: 'OTP verification failed. Please try again.' },
      { status: 500 }
    );
  }
}
