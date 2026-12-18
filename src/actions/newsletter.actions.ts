"use server";

import crypto from "crypto";
import dbConnect from "@/lib/db";
import NewsletterSubscriber from "@/models/NewsletterSubscriber";
import { auth } from "@/lib/auth";
import { getAppBaseUrl } from "@/lib/app-url";
import { sendEmail } from "@/lib/email";
import { rateLimit, getClientIp } from "@/lib/rate-limit";
import { headers } from "next/headers";
import type { ApiResponse } from "@/types";

function getUnsubscribeSecret(): string {
  return process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || "westbridge-newsletter-fallback";
}

function createUnsubscribeToken(email: string): string {
  return crypto
    .createHmac("sha256", getUnsubscribeSecret())
    .update(email.trim().toLowerCase())
    .digest("hex");
}

function verifyUnsubscribeToken(email: string, token: string): boolean {
  const expected = createUnsubscribeToken(email);
  if (expected.length !== token.length) return false;
  return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

/* ────────── Public: Subscribe to Newsletter ────────────────────────── */

export async function subscribeToNewsletter(
  email: string
): Promise<ApiResponse> {
  try {
    // 1. Rate Limit
    const headersList = await headers();
    const ip = getClientIp(headersList);
    const limit = rateLimit(ip, "form");

    if (!limit.success) {
      return {
        success: false,
        error: `Too many attempts. Please wait ${Math.ceil(limit.resetMs / 1000)} seconds.`,
      };
    }

    // 2. Simple email format validation
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      return { success: false, error: "Please enter a valid email address" };
    }

    await dbConnect();

    // 3. Check if already subscribed
    const existing = await NewsletterSubscriber.findOne({ email: trimmedEmail });
    if (existing) {
      if (existing.isActive) {
        return {
          success: true,
          message: "You are already subscribed to our newsletter!",
        };
      } else {
        // Re-activate subscription
        existing.isActive = true;
        existing.subscribedAt = new Date();
        await existing.save();
        return {
          success: true,
          message: "Welcome back! Your subscription is re-activated successfully.",
        };
      }
    }

    // 4. Create new subscriber
    await NewsletterSubscriber.create({
      email: trimmedEmail,
      isActive: true,
    });

    return {
      success: true,
      message: "Thank you for subscribing to our research newsletter!",
    };
  } catch (error) {
    console.error("subscribeToNewsletter error:", error);
    return {
      success: false,
      error: "Subscription failed. Please try again later.",
    };
  }
}

/* ────────── Admin: List All Subscribers ────────────────────────────── */

export async function getNewsletterSubscribers(): Promise<
  ApiResponse<any[]>
> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    await dbConnect();

    const subscribers = await NewsletterSubscriber.find()
      .sort({ subscribedAt: -1 })
      .lean();

    return {
      success: true,
      data: JSON.parse(JSON.stringify(subscribers)),
    };
  } catch (error) {
    console.error("getNewsletterSubscribers error:", error);
    return { success: false, error: "Failed to fetch newsletter subscribers" };
  }
}

/* ────────── Admin: Toggle Active State / Unsubscribe ───────────────── */

export async function toggleNewsletterSubscription(
  id: string,
  isActive: boolean
): Promise<ApiResponse> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    await dbConnect();

    const subscriber = await NewsletterSubscriber.findByIdAndUpdate(
      id,
      { isActive },
      { returnDocument: "after" }
    );

    if (!subscriber) {
      return { success: false, error: "Subscriber not found" };
    }

    return {
      success: true,
      message: isActive
        ? "Subscription activated successfully"
        : "Subscriber unsubscribed successfully",
    };
  } catch (error) {
    console.error("toggleNewsletterSubscription error:", error);
    return { success: false, error: "Failed to update subscriber status" };
  }
}

/* ────────── Admin: Send Newsletter Broadcast ───────────────────────── */

export async function sendNewsletterBroadcast(
  subject: string,
  content: string
): Promise<ApiResponse<{ sent: number; failed: number; total: number }>> {
  try {
    const session = await auth();
    if (!session?.user) {
      return { success: false, error: "Unauthorized" };
    }

    const cleanSubject = subject.trim();
    const cleanContent = content.trim();
    if (!cleanSubject || !cleanContent) {
      return { success: false, error: "Subject and message content are required." };
    }

    await dbConnect();

    const activeSubscribers = await NewsletterSubscriber.find({ isActive: true }).lean();
    if (activeSubscribers.length === 0) {
      return { success: false, error: "There are no active subscribers to email." };
    }

    const baseUrl = getAppBaseUrl();
    const formattedBody = cleanContent.replace(/\n/g, "<br/>");

    let sent = 0;
    let failed = 0;

    for (const sub of activeSubscribers) {
      const token = createUnsubscribeToken(sub.email);
      const unsubscribeUrl = `${baseUrl}/newsletter/unsubscribe?email=${encodeURIComponent(sub.email)}&token=${token}`;

      try {
        await sendEmail({
          to: sub.email,
          subject: cleanSubject,
          fromOrgAdmin: true,
          html: `
            <div style="font-family: Arial, sans-serif; line-height: 1.65; color: #0f172a; max-width: 640px; margin: 0 auto;">
              <h2 style="color: #1e3a5f;">${cleanSubject}</h2>
              <div>${formattedBody}</div>
              <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
              <p style="font-size: 12px; color: #64748b;">
                You received this email because you subscribed to Westbridge Research updates.
                <a href="${unsubscribeUrl}" style="color: #1e3a5f;">Unsubscribe</a>
              </p>
            </div>
          `,
        });
        sent += 1;
      } catch (err) {
        console.error(`Newsletter send failed for ${sub.email}:`, err);
        failed += 1;
      }
    }

    return {
      success: sent > 0,
      data: { sent, failed, total: activeSubscribers.length },
      message: `Broadcast finished: ${sent} sent, ${failed} failed.`,
      error: sent === 0 ? "All newsletter deliveries failed. Check SMTP configuration." : undefined,
    };
  } catch (error) {
    console.error("sendNewsletterBroadcast error:", error);
    return { success: false, error: "Failed to send newsletter broadcast" };
  }
}

/* ────────── Public: One-Click Unsubscribe ──────────────────────────── */

export async function unsubscribeByToken(
  email: string,
  token: string
): Promise<ApiResponse> {
  try {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim();

    if (!cleanEmail || !cleanToken || !verifyUnsubscribeToken(cleanEmail, cleanToken)) {
      return { success: false, error: "Invalid or expired unsubscribe link." };
    }

    await dbConnect();

    const subscriber = await NewsletterSubscriber.findOneAndUpdate(
      { email: cleanEmail },
      { isActive: false },
      { returnDocument: "after" }
    );

    if (!subscriber) {
      return { success: false, error: "Subscriber record not found." };
    }

    return {
      success: true,
      message: `${cleanEmail} has been unsubscribed from Westbridge Research updates.`,
    };
  } catch (error) {
    console.error("unsubscribeByToken error:", error);
    return { success: false, error: "Unable to process unsubscribe request." };
  }
}
