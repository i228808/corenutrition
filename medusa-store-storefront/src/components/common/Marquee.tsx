
const Marquee = () => {
    return (
        <div className="relative w-full bg-brand-lime overflow-hidden py-3 border-y border-brand-black">
            <div className="flex whitespace-nowrap animate-slide-left">
                {[...Array(10)].map((_, i) => (
                    <div key={i} className="flex items-center mx-4">
                        <span className="text-brand-black font-display uppercase text-xl md:text-2xl tracking-widest font-bold">
                            Elite Performance
                        </span>
                        <span className="mx-6 text-brand-black">•</span>
                        <span className="text-brand-black font-display uppercase text-xl md:text-2xl tracking-widest font-bold">
                            Authentic Products
                        </span>
                        <span className="mx-6 text-brand-black">•</span>
                        <span className="text-brand-black font-display uppercase text-xl md:text-2xl tracking-widest font-bold">
                            Fast Shipping
                        </span>
                        <span className="mx-6 text-brand-black">•</span>
                    </div>
                ))}
            </div>
        </div>
    )
}

export default Marquee
