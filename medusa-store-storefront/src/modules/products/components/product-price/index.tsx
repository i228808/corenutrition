import { clx } from "@medusajs/ui"

import { getProductPrice } from "@lib/util/get-product-price"
import { HttpTypes } from "@medusajs/types"

export default function ProductPrice({
  product,
  variant,
}: {
  product: HttpTypes.StoreProduct
  variant?: HttpTypes.StoreProductVariant
}) {
  const { cheapestPrice, variantPrice } = getProductPrice({
    product,
    variantId: variant?.id,
  })

  const selectedPrice = variant ? variantPrice : cheapestPrice

  if (!selectedPrice) {
    return <div className="block w-32 h-9 bg-gray-100 animate-pulse" />
  }

  return (
    <div className="flex flex-col text-white font-sans">
      <span
        className={clx("text-xl md:text-2xl font-bold tracking-wide", {
          "text-brand-lime": selectedPrice.price_type === "sale",
          "text-white": selectedPrice.price_type !== "sale",
        })}
      >
        {!variant && <span className="text-brand-grey text-lg font-normal mr-2">From</span>}
        <span
          data-testid="product-price"
          data-value={selectedPrice.calculated_price_number}
        >
          {selectedPrice.calculated_price}
        </span>
      </span>
      {selectedPrice.price_type === "sale" && (
        <div className="flex items-center gap-x-2 mt-1">
          <p>
            <span className="text-brand-grey text-sm">Original: </span>
            <span
              className="line-through text-brand-grey text-sm"
              data-testid="original-product-price"
              data-value={selectedPrice.original_price_number}
            >
              {selectedPrice.original_price}
            </span>
          </p>
          <span className="text-brand-lime font-bold text-sm bg-brand-lime/10 px-2 py-0.5 rounded-sm">
            -{selectedPrice.percentage_diff}%
          </span>
        </div>
      )}
    </div>
  )
}
