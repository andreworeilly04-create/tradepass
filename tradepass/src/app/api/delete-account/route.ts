import { NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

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

    // 2. Check for an active, non-canceling paid subscription
    const userRef = adminDb.collection("users").doc(uid);
    const userSnap = await userRef.get();

    if (userSnap.exists) {
      const userData = userSnap.data() || {};
      const status = userData.subscriptionStatus;
      const planTier = String(userData.planTier || "").toLowerCase();
      const isFreePlan = !planTier || planTier.includes("free");
      const cancelAtPeriodEnd = Boolean(userData.cancelAtPeriodEnd);

      const hasUnCanceledPaidSub =
        !isFreePlan &&
        (status === "active" || status === "trialing") &&
        !cancelAtPeriodEnd;

      if (hasUnCanceledPaidSub) {
        return NextResponse.json(
          {
            error:
              "Please cancel your active subscription in Billing before deleting your account.",
          },
          { status: 400 }
        );
      }
    }

    // 3. Recursively delete user document and nested subcollections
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