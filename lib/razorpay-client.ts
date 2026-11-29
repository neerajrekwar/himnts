import type { AdminBooking } from "@/lib/admin-types";
import type { RazorpayPaymentMode } from "@/lib/razorpay";

export interface RazorpayOrderRequestPayload {
  packageId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  pincode: string;
  area: string;
  eventDate: string;
  timeSlot: string;
  isEmergency: boolean;
  customTime?: string;
  addonIds?: string[];
  couponCode?: string;
  notes?: string;
  paymentMode: RazorpayPaymentMode;
}

interface RazorpayHandlerResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  modal?: {
    ondismiss?: () => void;
  };
  handler: (response: RazorpayHandlerResponse) => void;
}

interface RazorpayInstance {
  open: () => void;
  on: (
    event: "payment.failed",
    cb: (resp: { error?: { description?: string } }) => void
  ) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayInstance;
  }
}

let scriptPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener("load", () => resolve(Boolean(window.Razorpay)));
      existing.addEventListener("error", () => resolve(false));
      return;
    }

    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptPromise;
}

export async function runRazorpayBookingCheckout(params: {
  payload: RazorpayOrderRequestPayload;
  description: string;
}): Promise<{ ok: true; booking: AdminBooking } | { ok: false; error: string }> {
  try {
    const orderRes = await fetch("/api/payments/razorpay/create-order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(params.payload),
    });

    const orderData = (await orderRes.json().catch(() => ({}))) as {
      error?: string;
      keyId?: string;
      orderId?: string;
      amount?: number;
      currency?: string;
    };

    if (
      !orderRes.ok ||
      !orderData.keyId ||
      !orderData.orderId ||
      !orderData.amount
    ) {
      return {
        ok: false,
        error:
          orderData.error || "Unable to initiate Razorpay payment order.",
      };
    }

    const loaded = await loadRazorpayCheckoutScript();
    if (!loaded || !window.Razorpay) {
      return {
        ok: false,
        error:
          "Failed to load Razorpay Checkout SDK. Check your internet connection and try again.",
      };
    }

    return await new Promise((resolve) => {
      let settled = false;
      const RazorpayCtor = window.Razorpay!;
      const rzp = new RazorpayCtor({
        key: orderData.keyId!,
        amount: orderData.amount!,
        currency: orderData.currency || "INR",
        name: "Himnts Celebrations",
        description: params.description,
        order_id: orderData.orderId!,
        prefill: {
          name: params.payload.customerName,
          email: params.payload.customerEmail || undefined,
          contact: params.payload.customerPhone,
        },
        theme: { color: "#FF4D00" },
        modal: {
          ondismiss: () => {
            if (!settled) {
              settled = true;
              resolve({
                ok: false,
                error: "Payment window closed before completing payment.",
              });
            }
          },
        },
        handler: async (response) => {
          try {
            const verifyRes = await fetch("/api/payments/razorpay/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({
                ...response,
                bookingPayload: params.payload,
              }),
            });
            const verifyData = (await verifyRes.json().catch(() => ({}))) as {
              ok?: boolean;
              booking?: AdminBooking;
              error?: string;
            };
            if (!verifyRes.ok || !verifyData.ok || !verifyData.booking) {
              settled = true;
              resolve({
                ok: false,
                error:
                  verifyData.error ||
                  "Payment captured but verification failed. Contact support.",
              });
              return;
            }
            settled = true;
            resolve({ ok: true, booking: verifyData.booking });
          } catch {
            settled = true;
            resolve({
              ok: false,
              error: "Network error while verifying Razorpay payment.",
            });
          }
        },
      });

      rzp.on("payment.failed", (resp) => {
        if (!settled) {
          settled = true;
          resolve({
            ok: false,
            error:
              resp.error?.description || "Razorpay payment failed or declined.",
          });
        }
      });

      rzp.open();
    });
  } catch {
    return {
      ok: false,
      error: "Unexpected error while initializing Razorpay checkout.",
    };
  }
}
