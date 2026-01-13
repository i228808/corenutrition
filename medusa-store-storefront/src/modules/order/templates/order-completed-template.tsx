import { Heading } from "@medusajs/ui"
import { cookies as nextCookies } from "next/headers"

import CartTotals from "@modules/common/components/cart-totals"
import Help from "@modules/order/components/help"
import Items from "@modules/order/components/items"
import OnboardingCta from "@modules/order/components/onboarding-cta"
import OrderDetails from "@modules/order/components/order-details"
import ShippingDetails from "@modules/order/components/shipping-details"
import PaymentDetails from "@modules/order/components/payment-details"
import { HttpTypes } from "@medusajs/types"

type OrderCompletedTemplateProps = {
  order: HttpTypes.StoreOrder
}

export default async function OrderCompletedTemplate({
  order,
}: OrderCompletedTemplateProps) {
  const cookies = await nextCookies()

  const isOnboarding = cookies.get("_medusa_onboarding")?.value === "true"

  return (
    <div className="py-6 min-h-[calc(100vh-64px)]">
      <div className="content-container flex flex-col justify-center items-center gap-y-10 max-w-4xl h-full w-full">
        {isOnboarding && <OnboardingCta orderId={order.id} />}
        <div
          className="flex flex-col gap-4 max-w-4xl h-full w-full py-10"
          data-testid="order-complete-container"
        >
          <Heading
            level="h1"
            className="flex flex-col gap-y-3 text-ui-fg-base text-3xl mb-4"
          >
            <span className="text-brand-lime uppercase">Thank you!</span>
            <span className="text-brand-white">Your order was placed successfully.</span>
          </Heading>

          <div className="bg-brand-surface border border-brand-lime p-6 w-full mb-6 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              {/* Decorative background element if needed, simply keeping it clean for now */}
            </div>
            <h3 className="text-brand-lime font-display uppercase text-xl mb-4 tracking-wider">Payment Instructions</h3>
            <div className="flex flex-col gap-y-3 text-brand-white text-base-regular">
              <div className="flex flex-col sm:grid sm:grid-cols-[140px_1fr] gap-x-4 gap-y-1 items-baseline">
                <span className="text-brand-grey uppercase text-small-regular tracking-wide">Bank Name</span>
                <span className="font-medium">Bank Alfalah</span>
              </div>
              <div className="flex flex-col sm:grid sm:grid-cols-[140px_1fr] gap-x-4 gap-y-1 items-baseline">
                <span className="text-brand-grey uppercase text-small-regular tracking-wide">Account Title</span>
                <span className="font-medium">Ibrahim Ahmad</span>
              </div>
              <div className="flex flex-col sm:grid sm:grid-cols-[140px_1fr] gap-x-4 gap-y-1 items-baseline">
                <span className="text-brand-grey uppercase text-small-regular tracking-wide">Account Number</span>
                <span className="font-mono text-lg tracking-wider text-brand-lime break-all">55845002591858</span>
              </div>

              <div className="mt-6 pt-6 border-t border-brand-grey/20">
                <p className="text-brand-white">
                  Please send payment screenshot along with <span className="text-brand-lime">Order #{order.display_id}</span> to WhatsApp:
                </p>
                <div className="mt-3 flex items-center gap-x-3">
                  <div className="px-4 py-2 bg-brand-white/5 border border-brand-white/10 rounded-none inline-block">
                    <span className="text-xl font-display tracking-widest text-brand-lime">+92 306 9527474</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <OrderDetails order={order} />
          <Heading level="h2" className="flex flex-row text-3xl-regular text-brand-white">
            Summary
          </Heading>
          <Items order={order} />
          <CartTotals totals={order} />
          <ShippingDetails order={order} />
          <PaymentDetails order={order} />
          <Help />
        </div>
      </div>
    </div>
  )
}
