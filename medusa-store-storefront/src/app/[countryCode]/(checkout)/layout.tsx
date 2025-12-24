import LocalizedClientLink from "@modules/common/components/localized-client-link"
import ChevronDown from "@modules/common/icons/chevron-down"
import AnimatedLogo from "@components/common/AnimatedLogo"

export default function CheckoutLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="w-full bg-brand-black relative small:min-h-screen text-white font-sans">
      <div className="h-20 bg-brand-black border-b border-brand-dark">
        <nav className="flex h-full items-center content-container justify-between">
          <LocalizedClientLink
            href="/cart"
            className="text-lg text-white flex items-center gap-x-2 uppercase flex-1 basis-0 group hover:text-brand-lime transition-colors"
            data-testid="back-to-cart-link"
          >
            <ChevronDown className="rotate-90 text-brand-lime" size={20} />
            <span className="mt-px hidden small:block font-display tracking-widest">
              Back to shopping cart
            </span>
            <span className="mt-px block small:hidden font-display tracking-widest">
              Back
            </span>
          </LocalizedClientLink>
          <LocalizedClientLink
            href="/"
            className="text-white hover:text-brand-lime transition-colors uppercase"
            data-testid="store-link"
          >
            <AnimatedLogo />
          </LocalizedClientLink>
          <div className="flex-1 basis-0" />
        </nav>
      </div>
      <div className="relative" data-testid="checkout-container">{children}</div>
      <div className="py-4 w-full flex items-center justify-center text-brand-grey text-xs">
        © {new Date().getFullYear()} CORENUTRITION PK. ALL RIGHTS RESERVED.
      </div>
    </div>
  )
}
