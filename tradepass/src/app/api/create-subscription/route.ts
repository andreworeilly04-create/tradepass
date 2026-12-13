import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { adminDb } from '@/lib/firebaseAdmin';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-11-18.endive' as any,
});

const SUBSCRIPTION_EXPANDS = [
  'latest_invoice.confirmation_secret',
  'pending_setup_intent',
] as const;

const TERMINAL_PI_STATUSES = new Set([
  'succeeded',
  'canceled',
  'processing',
]);

// ==========================================
// TRADEPASS TIER CONFIGURATION
// ==========================================

function getTierDetails(priceId: string) {
  if (priceId === process.env.NEXT_PUBLIC_STRIPE_STANDARD_PRICE_ID) {
    return {
      rank: 1,
      planTier: 'Standard Crew',
      maxWorkers: 10,
    };
  }

  if (priceId === process.env.NEXT_PUBLIC_STRIPE_PRO_PRICE_ID) {
    return {
      rank: 2,
      planTier: 'Crew Pro',
      maxWorkers: 25,
    };
  }

  if (priceId === process.env.NEXT_PUBLIC_STRIPE_ENTERPRISE_PRICE_ID) {
    return {
      rank: 3,
      planTier: 'Multi-Crew Enterprise',
      maxWorkers: 999,
    };
  }

  return null;
}

// ==========================================
// GET PAYMENT OR SETUP INTENT CLIENT SECRET
// ==========================================

async function getSubscriptionClientSecret(
  subscription: Stripe.Subscription
): Promise<{
  clientSecret: string | null;
  intentType: 'payment' | 'setup' | null;
  alreadyPaid?: boolean;
}> {
  let setupIntent: any = subscription.pending_setup_intent;
  const latestInvoice: any = subscription.latest_invoice;

  if (latestInvoice) {
    let invoice: any = latestInvoice;

    if (typeof latestInvoice === 'string') {
      invoice = await stripe.invoices.retrieve(latestInvoice, {
        expand: ['confirmation_secret'],
      });
    }

    if (invoice?.status === 'paid') {
      return {
        clientSecret: null,
        intentType: null,
        alreadyPaid: true,
      };
    }

    const secret = invoice?.confirmation_secret?.client_secret;

    if (typeof secret === 'string' && secret.startsWith('pi_')) {
      const piId = secret.split('_secret_')[0];
      try {
        const pi = await stripe.paymentIntents.retrieve(piId);

        if (pi.status === 'succeeded') {
          return {
            clientSecret: null,
            intentType: null,
            alreadyPaid: true,
          };
        }

        if (
          !TERMINAL_PI_STATUSES.has(pi.status) &&
          (pi.status === 'requires_payment_method' ||
            pi.status === 'requires_confirmation' ||
            pi.status === 'requires_action')
        ) {
          return {
            clientSecret: secret,
            intentType: 'payment',
          };
        }

        return {
          clientSecret: null,
          intentType: null,
        };
      } catch (err) {
        console.warn('Could not verify PaymentIntent status:', err);
        return {
          clientSecret: null,
          intentType: null,
        };
      }
    } else if (
      secret &&
      invoice?.status !== 'void' &&
      invoice?.status !== 'uncollectible'
    ) {
      return {
        clientSecret: secret,
        intentType: 'payment',
      };
    }
  }

  if (typeof setupIntent === 'string') {
    setupIntent = await stripe.setupIntents.retrieve(setupIntent);
  }

  if (
    setupIntent?.client_secret &&
    setupIntent.status !== 'succeeded' &&
    setupIntent.status !== 'canceled'
  ) {
    return {
      clientSecret: setupIntent.client_secret,
      intentType: 'setup',
    };
  }

  return {
    clientSecret: null,
    intentType: null,
  };
}

// ==========================================
// SAVE A CONFIRMED SUBSCRIPTION TIER
// ==========================================

async function saveSubscriptionTier(
  uid: string,
  subscription: Stripe.Subscription,
  tier: {
    planTier: string;
    maxWorkers: number;
  }
) {
  await adminDb.collection('users').doc(uid).set(
    {
      planTier: tier.planTier,
      maxWorkers: tier.maxWorkers,
      subscriptionId: subscription.id,
      subscriptionStatus: subscription.status,
      cancelAtPeriodEnd: subscription.cancel_at_period_end ?? false,
      updatedAt: new Date(),
    },
    { merge: true }
  );
}

// ==========================================
// VOID ANY OPEN INVOICE BEFORE CANCELING
// ==========================================

async function cancelAndVoidSubscription(
  subscription: Stripe.Subscription
) {
  const latestInvoice = subscription.latest_invoice;
  const invoiceId =
    typeof latestInvoice === 'string'
      ? latestInvoice
      : latestInvoice?.id;

  if (invoiceId) {
    try {
      const invoice = await stripe.invoices.retrieve(invoiceId);
      if (invoice.status === 'open') {
        await stripe.invoices.voidInvoice(invoiceId);
      }
    } catch (err) {
      console.warn('Could not void open invoice:', err);
    }
  }

  try {
    await stripe.subscriptions.cancel(subscription.id);
  } catch (err: any) {
    if (err?.code !== 'resource_missing') {
      throw err;
    }
    console.warn(
      `Subscription ${subscription.id} already missing during cancel.`
    );
  }
}

// ==========================================
// MAIN SUBSCRIPTION API
// ==========================================

export async function POST(req: Request) {
  try {
    const {
      email,
      companyName,
      priceId,
      uid,
      subscriptionId,
    } = await req.json();

    if (!email || !priceId || !uid) {
      return NextResponse.json(
        {
          error: 'Missing required fields (email, priceId, uid).',
        },
        { status: 400 }
      );
    }

    // ==========================================
    // VALIDATE SELECTED TIER
    // ==========================================

    const newTier = getTierDetails(priceId);

    if (!newTier) {
      return NextResponse.json(
        { error: 'Invalid subscription price selected.' },
        { status: 400 }
      );
    }

    // ==========================================
    // CHECK FIRESTORE USER STATE (FREE TIER RESETS PAID SUBS)
    // ==========================================

    const userSnap = await adminDb.collection('users').doc(uid).get();
    const userData = userSnap.exists ? userSnap.data() : null;
    const isCurrentlyOnFreeTier =
      (userData?.planTier || '').toString().toLowerCase() === 'free' &&
      !userData?.subscriptionId;

    // ==========================================
    // FIND OR CREATE STRIPE CUSTOMER (STRICT UID MATCH)
    // ==========================================

    const customers = await stripe.customers.list({
      email,
      limit: 10,
    });

    let customer = customers.data.find(
      (item) => item.metadata?.firebaseUID === uid
    );

    if (!customer) {
      customer = await stripe.customers.create({
        email,
        name: companyName,
        metadata: {
          firebaseUID: uid,
          companyName: companyName || '',
        },
      });
    } else {
      customer = await stripe.customers.update(customer.id, {
        email,
        name: companyName,
        metadata: {
          ...customer.metadata,
          firebaseUID: uid,
          companyName: companyName || '',
        },
      });
    }

    // ==========================================
    // FIND EXISTING SUBSCRIPTION
    // ==========================================

    let activeSubId: string | null = isCurrentlyOnFreeTier
      ? null
      : subscriptionId || userData?.subscriptionId || null;

    if (activeSubId) {
      try {
        await stripe.subscriptions.retrieve(activeSubId);
      } catch (err: any) {
        console.warn(
          `Passed subscriptionId "${activeSubId}" not found, clearing stale ID and falling back to customer lookup.`
        );
        activeSubId = null;
        await adminDb.collection('users').doc(uid).set(
          { subscriptionId: null, updatedAt: new Date() },
          { merge: true }
        );
      }
    }

    if (!activeSubId && !isCurrentlyOnFreeTier) {
      const existingSubs = await stripe.subscriptions.list({
        customer: customer.id,
        status: 'all',
        limit: 20,
      });

      const existingSubscription = existingSubs.data.find(
        (sub) =>
          sub.status === 'active' ||
          sub.status === 'trialing' ||
          sub.status === 'past_due' ||
          sub.status === 'unpaid' ||
          sub.status === 'incomplete'
      );

      if (existingSubscription) {
        activeSubId = existingSubscription.id;
      }
    }

    // ==========================================
    // SCENARIO A: EXISTING SUBSCRIPTION
    // ==========================================

    if (activeSubId) {
      let subscription: Stripe.Subscription | null = null;

      try {
        subscription = await stripe.subscriptions.retrieve(activeSubId, {
          expand: [...SUBSCRIPTION_EXPANDS],
        });
      } catch (err: any) {
        console.warn(
          `Subscription "${activeSubId}" could not be retrieved during scenario handling, falling back to new subscription.`
        );
        activeSubId = null;
        await adminDb.collection('users').doc(uid).set(
          { subscriptionId: null, updatedAt: new Date() },
          { merge: true }
        );
      }

      if (subscription && activeSubId) {
        const subscriptionCustomer =
          typeof subscription.customer === 'string'
            ? subscription.customer
            : subscription.customer.id;

        if (subscriptionCustomer !== customer.id) {
          return NextResponse.json(
            {
              error: 'Subscription does not belong to this customer.',
            },
            { status: 403 }
          );
        }

        // ==========================================
        // HANDLE PREVIOUS INCOMPLETE SUBSCRIPTION
        // ==========================================

        if (subscription.status === 'incomplete') {
          const currentItem = subscription.items.data[0];

          if (currentItem?.price.id === priceId) {
            const intent = await getSubscriptionClientSecret(subscription);

            if (intent.alreadyPaid) {
              await saveSubscriptionTier(uid, subscription, newTier);
              return NextResponse.json({
                success: true,
                isNoPaymentRequired: true,
                subscriptionId: subscription.id,
              });
            }

            if (intent.clientSecret) {
              return NextResponse.json({
                success: true,
                subscriptionId: subscription.id,
                clientSecret: intent.clientSecret,
                intentType: intent.intentType,
              });
            }
          }

          if (currentItem) {
            try {
              const updatedIncomplete = await stripe.subscriptions.update(
                subscription.id,
                {
                  items: [
                    {
                      id: currentItem.id,
                      price: priceId,
                    },
                  ],
                  payment_behavior: 'default_incomplete',
                  payment_settings: {
                    save_default_payment_method: 'on_subscription',
                  },
                  expand: [...SUBSCRIPTION_EXPANDS],
                }
              );

              const intent = await getSubscriptionClientSecret(
                updatedIncomplete
              );

              if (intent.alreadyPaid) {
                await saveSubscriptionTier(uid, updatedIncomplete, newTier);
                return NextResponse.json({
                  success: true,
                  isNoPaymentRequired: true,
                  subscriptionId: updatedIncomplete.id,
                });
              }

              if (intent.clientSecret) {
                return NextResponse.json({
                  success: true,
                  subscriptionId: updatedIncomplete.id,
                  clientSecret: intent.clientSecret,
                  intentType: intent.intentType,
                });
              }
            } catch (err) {
              console.warn(
                'Could not update incomplete subscription in-place, recreating:',
                err
              );
            }
          }

          await cancelAndVoidSubscription(subscription);
          activeSubId = null;
        }

        // ==========================================
        // HANDLE PAST-DUE OR UNPAID SUBSCRIPTION
        // ==========================================

        else if (
          subscription.status === 'past_due' ||
          subscription.status === 'unpaid'
        ) {
          const currentItem = subscription.items.data[0];

          if (currentItem?.price.id === priceId) {
            const intent = await getSubscriptionClientSecret(subscription);

            if (intent.alreadyPaid) {
              await saveSubscriptionTier(uid, subscription, newTier);
              return NextResponse.json({
                success: true,
                isNoPaymentRequired: true,
                subscriptionId: subscription.id,
              });
            }

            if (intent.clientSecret) {
              return NextResponse.json({
                success: true,
                subscriptionId: subscription.id,
                clientSecret: intent.clientSecret,
                intentType: intent.intentType,
              });
            }
          }

          await cancelAndVoidSubscription(subscription);
          activeSubId = null;
        }

        // ==========================================
        // HANDLE ACTIVE OR TRIALING SUBSCRIPTION
        // ==========================================

        else if (
          subscription.status === 'active' ||
          subscription.status === 'trialing'
        ) {
          const currentItem = subscription.items.data[0];

          if (!currentItem) {
            return NextResponse.json(
              { error: 'No subscription item was found.' },
              { status: 400 }
            );
          }

          const currentTier = getTierDetails(currentItem.price.id);

          if (!currentTier) {
            return NextResponse.json(
              {
                error:
                  'The current subscription tier could not be identified.',
              },
              { status: 400 }
            );
          }

          // ==========================================
          // SAME TIER: SYNC FIRESTORE & RETURN NO-CHANGE
          // ==========================================

          if (currentItem.price.id === priceId) {
            await saveSubscriptionTier(uid, subscription, newTier);

            return NextResponse.json({
              success: true,
              isNoChange: true,
              subscriptionId: subscription.id,
            });
          }

          // ==========================================
          // DOWNGRADE
          // ==========================================

          if (newTier.rank < currentTier.rank) {
            const updatedSubscription = await stripe.subscriptions.update(
              subscription.id,
              {
                items: [
                  {
                    id: currentItem.id,
                    price: priceId,
                  },
                ],
                proration_behavior: 'none',
                cancel_at_period_end: false,
              }
            );

            await saveSubscriptionTier(uid, updatedSubscription, newTier);

            return NextResponse.json({
              success: true,
              isDowngrade: true,
              subscriptionId: updatedSubscription.id,
            });
          }

          // ==========================================
          // UPGRADE (PENDING_IF_INCOMPLETE KEEPS CURRENT PLAN ACTIVE)
          // ==========================================

          const updatedSubscription = await stripe.subscriptions.update(
            subscription.id,
            {
              items: [
                {
                  id: currentItem.id,
                  price: priceId,
                },
              ],
              proration_behavior: 'always_invoice',
              cancel_at_period_end: false,
              payment_behavior: 'pending_if_incomplete',
              expand: [...SUBSCRIPTION_EXPANDS],
            }
          );

          const intent = await getSubscriptionClientSecret(
            updatedSubscription
          );

          if (intent.alreadyPaid) {
            await saveSubscriptionTier(uid, updatedSubscription, newTier);

            return NextResponse.json({
              success: true,
              isNoPaymentRequired: true,
              subscriptionId: updatedSubscription.id,
            });
          }

          if (intent.clientSecret) {
            return NextResponse.json({
              success: true,
              subscriptionId: updatedSubscription.id,
              clientSecret: intent.clientSecret,
              intentType: intent.intentType,
            });
          }

          const updatedItem = updatedSubscription.items.data.find(
            (item) => item.price.id === priceId
          );

          if (
            updatedItem &&
            !(updatedSubscription as any).pending_update &&
            (updatedSubscription.status === 'active' ||
              updatedSubscription.status === 'trialing')
          ) {
            await saveSubscriptionTier(uid, updatedSubscription, newTier);

            return NextResponse.json({
              success: true,
              isNoPaymentRequired: true,
              subscriptionId: updatedSubscription.id,
            });
          }

          return NextResponse.json(
            {
              success: false,
              error:
                'Stripe did not generate a payment confirmation. Please check the subscription invoice and try again.',
              subscriptionId: updatedSubscription.id,
            },
            { status: 400 }
          );
        }

        // ==========================================
        // HANDLE CANCELED OR EXPIRED SUBSCRIPTION
        // ==========================================

        else {
          activeSubId = null;
        }
      }
    }

    // ==========================================
    // SCENARIO B: BRAND-NEW OR RENEWED SUBSCRIPTION
    // ==========================================

    const existingLeftoverSubs = await stripe.subscriptions.list({
      customer: customer.id,
      status: 'all',
      limit: 20,
    });

    for (const oldSubscription of existingLeftoverSubs.data) {
      if (
        oldSubscription.status === 'incomplete' ||
        oldSubscription.status === 'active' ||
        oldSubscription.status === 'trialing'
      ) {
        await cancelAndVoidSubscription(oldSubscription);
      }
    }

    const subscription = await stripe.subscriptions.create({
      customer: customer.id,
      items: [
        {
          price: priceId,
        },
      ],
      payment_behavior: 'default_incomplete',
      collection_method: 'charge_automatically',
      payment_settings: {
        save_default_payment_method: 'on_subscription',
      },
      metadata: {
        firebaseUID: uid,
      },
      expand: [...SUBSCRIPTION_EXPANDS],
    });

    const intent = await getSubscriptionClientSecret(subscription);

    await adminDb.collection('users').doc(uid).set(
      {
        companyName,
        email,
        subscriptionId: subscription.id,
        cancelAtPeriodEnd: false,
        subscriptionStatus: subscription.status,
        updatedAt: new Date(),
      },
      { merge: true }
    );

    if (intent.alreadyPaid) {
      await saveSubscriptionTier(uid, subscription, newTier);

      return NextResponse.json({
        success: true,
        isNoPaymentRequired: true,
        subscriptionId: subscription.id,
      });
    }

    if (intent.clientSecret) {
      return NextResponse.json({
        success: true,
        subscriptionId: subscription.id,
        clientSecret: intent.clientSecret,
        intentType: intent.intentType,
      });
    }

    if (
      subscription.status === 'active' ||
      subscription.status === 'trialing'
    ) {
      await saveSubscriptionTier(uid, subscription, newTier);

      return NextResponse.json({
        success: true,
        isNoPaymentRequired: true,
        subscriptionId: subscription.id,
      });
    }

    return NextResponse.json(
      {
        success: false,
        error:
          'Stripe did not generate a payment confirmation. Please try again or contact support.',
        subscriptionId: subscription.id,
      },
      { status: 400 }
    );
  } catch (err: any) {
    console.error('Subscription API Error:', err);

    return NextResponse.json(
      {
        success: false,
        error: err.message || 'Failed to process subscription.',
      },
      { status: 500 }
    );
  }
}