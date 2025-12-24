import { Text } from "@medusajs/ui"
import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Thumbnail from "../thumbnail"
import PreviewPrice from "./price"

export default async function ProductPreview({
  product,
  isFeatured,
  region,
}: {
  product: HttpTypes.StoreProduct
  isFeatured?: boolean
  region: HttpTypes.StoreRegion
}) {
  const { cheapestPrice } = getProductPrice({
    product,
  })

  return (
    <LocalizedClientLink href={`/products/${product.handle}`} className="group block relative overflow-hidden bg-brand-surface border border-brand-dark hover:border-brand-lime/50 transition-all duration-300">
      <div data-testid="product-wrapper" className="relative aspect-[3/4]">
        <div className="absolute inset-0 z-10 transition-transform duration-500 group-hover:scale-105">
          <Thumbnail
            thumbnail={product.thumbnail}
            images={product.images}
            size="full"
            isFeatured={isFeatured}
          />
        </div>
        {/* Overlay Gradient */}
        <div className="absolute inset-0 z-20 bg-gradient-to-t from-brand-black/90 via-transparent to-transparent opacity-60 group-hover:opacity-40 transition-opacity" />

        {/* Quick Add Button (Slide Up) */}
        <div className="absolute bottom-0 left-0 right-0 z-30 transform translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-brand-lime text-brand-black font-display uppercase tracking-widest text-center py-3 font-bold hover:bg-brand-limeHover">
          Quick View
        </div>
      </div>

      <div className="p-4 bg-brand-surface relative z-20">
        <div className="flex flex-col gap-1">
          <Text className="text-white font-display text-lg leading-none uppercase tracking-wide group-hover:text-brand-lime transition-colors duration-200 truncate" data-testid="product-title">
            {product.title}
          </Text>
          <div className="flex items-center gap-x-2 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
            {cheapestPrice && <PreviewPrice price={cheapestPrice} />}
          </div>
        </div>
      </div>
    </LocalizedClientLink>
  )
}
