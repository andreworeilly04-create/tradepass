import { NextResponse } from "next/server";
import Stripe from "stripe";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

async function cancelUserStripeSubscriptions(userData: Record<string, any>) {
  const subscriptionIds = new Set<string>();

  // 1. Check the saved subscriptionId directly
  if (typeof userData.subscriptionId === "string" && userData.subscriptionId) {
    subscriptionIds.add(userData.subscriptionId);
  }

  // 2. Fallback: look up any non-canceled subscriptions by Stripe Customer ID
  const customerId =
    userData.stripeCustomerId || userData.customerId || userData.stripeId;

  if (typeof customerId === "string" && customerId) {
    const subs = await stripe.subscriptions.list({
      customer: customerId,
      status: "all",
      limit: 20,
    });

    for (const sub of subs.data) {
      if (sub.status !== "canceled") {
        subscriptionIds.add(sub.id);
      }
    }
  }

  // 3. Immediately cancel each subscription so it leaves the Active tab
  for (const subId of subscriptionIds) {
    try {
      await stripe.subscriptions.cancel(subId);
    } catch (stripeErr: any) {
      // Ignore if already deleted/canceled in Stripe
      if (stripeErr?.code !== "resource_missing") {
        throw stripeErr;
      }
    }
  }
}

export async function POST(req: Request) {
  try {
    // 1. Verify Firebase ID token from Authorization header
    const authHeader = req.headers.get("authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const idToken = authHeader.split("Bearer ")[1];
    const decoded = await adminAuth.verifyIdToken(idToken);
    const uid = decoded.uid;

    // 2. Cancel Stripe subscriptions first (fail safe if Stripe errors)
    const userRef = adminDb.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (userSnap.exists) {
      const userData = userSnap.data() || {};
      try {
        await cancelUserStripeSubscriptions(userData);
      } catch (stripeErr) {
        console.error("Stripe cancel error:", stripeErr);
        return NextResponse.json(
          {
            error:
              "Could not cancel your Stripe subscription. Account was not deleted.",
          },
          { status: 502 }
        );
      }
    }

    // 3. Recursively delete user document and all nested subcollections
    await adminDb.recursiveDelete(userRef);

    // 4. Delete the Firebase Auth user
    await adminAuth.deleteUser(uid);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Account deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete account. Please try again." },
      { status: 500 }
    );
  }
}