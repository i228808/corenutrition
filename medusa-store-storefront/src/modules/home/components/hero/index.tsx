import { Button, Heading } from "@medusajs/ui"
import LocalizedClientLink from "@modules/common/components/localized-client-link"

const Hero = () => {
  return (
    <div className="h-[90vh] w-full relative bg-brand-black overflow-hidden flex items-center justify-center border-b border-brand-lime/20">
      {/* Background Effects */}
      <div className="absolute inset-0 z-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-brand-surface via-brand-black to-black opacity-80" />
        <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-10 brightness-100 contrast-150 mix-blend-overlay" />
        {/* Animated Grid */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2937_1px,transparent_1px),linear-gradient(to_bottom,#1f2937_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,#000_70%,transparent_100%)] opacity-20" />
      </div>

      <div className="relative z-10 flex flex-col justify-center items-center text-center p-6 gap-8 max-w-5xl mx-auto">
        <div className="flex flex-col gap-2 animate-fade-in-top">
          <span className="text-brand-lime font-sans tracking-[0.3em] text-sm uppercase font-semibold">
            The New Standard in Performance
          </span>
          <Heading
            level="h1"
            className="text-6xl md:text-9xl leading-[0.9] text-white font-display uppercase tracking-tighter"
          >
            Dominate <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-white to-brand-grey">Your Limits</span>
          </Heading>
        </div>

        <p className="text-brand-grey max-w-lg text-lg md:text-xl font-sans leading-relaxed animate-fade-in-top [animation-delay:200ms]">
          Premium supplements engineered for the elite. Fuel your ambition with 100% authentic products.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 animate-fade-in-top [animation-delay:400ms]">
          <LocalizedClientLink href="/store">
            <Button
              variant="secondary"
              className="bg-brand-lime text-brand-black hover:bg-brand-limeHover border-none rounded-none px-8 py-4 h-auto text-lg font-display uppercase tracking-wide transition-transform hover:scale-105"
            >
              Shop Collection
            </Button>
          </LocalizedClientLink>
          <LocalizedClientLink href="/account">
            <Button
              variant="transparent"
              className="text-white border border-brand-grey/30 hover:bg-white/10 rounded-none px-8 py-4 h-auto text-lg font-display uppercase tracking-wide"
            >
              Join the Club
            </Button>
          </LocalizedClientLink>
        </div>
      </div>

      {/* Decorative Bottom Fade */}
      <div className="absolute bottom-0 left-0 w-full h-24 bg-gradient-to-t from-brand-black to-transparent z-20" />
    </div>
  )
}

export default Hero

