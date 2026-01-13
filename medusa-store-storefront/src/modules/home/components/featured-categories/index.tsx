
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { Text } from "@medusajs/ui"

export default function FeaturedCategories({
    categories,
}: {
    categories: HttpTypes.StoreProductCategory[]
}) {
    if (!categories.length) return null

    return (
        <div className="py-24 bg-brand-dark border-t border-brand-lime/10">
            <div className="content-container">
                <div className="flex flex-col items-center mb-16 text-center">
                    <span className="text-brand-lime font-sans uppercase tracking-[0.2em] text-sm font-bold mb-2">Shop By Category</span>
                    <Text className="text-4xl md:text-5xl font-display uppercase tracking-tighter text-white">
                        Find Your Edge
                    </Text>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {categories
                        .filter((c) => !c.parent_category)
                        .map((c) => (
                            <LocalizedClientLink
                                key={c.id}
                                href={`/categories/${c.handle}`}
                                className="group relative h-80 w-full overflow-hidden bg-brand-surface border border-brand-grey/20 hover:border-brand-lime transition-colors"
                            >
                                {/* Fallback pattern if no image */}
                                <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_50%,transparent_75%,transparent_100%)] bg-[length:20px_20px]" />

                                <div className="absolute inset-0 flex items-center justify-center p-6 z-10">
                                    <div className="border border-brand-lime/50 p-6 w-full h-full flex items-center justify-center relative backdrop-blur-sm bg-brand-black/40 group-hover:bg-brand-black/60 transition-colors">
                                        <Text className="text-2xl md:text-3xl font-display uppercase tracking-widest text-white group-hover:text-brand-lime transition-colors text-center leading-normal">
                                            {c.name}
                                        </Text>

                                        {/* Decorative corners - hidden on mobile */}
                                        <div className="hidden md:block absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-brand-lime" />
                                        <div className="hidden md:block absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-brand-lime" />
                                        <div className="hidden md:block absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-brand-lime" />
                                        <div className="hidden md:block absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-brand-lime" />
                                    </div>
                                </div>
                            </LocalizedClientLink>
                        ))}
                </div>
            </div>
        </div>
    )
}
