import { listProducts } from "@lib/data/products"
import { HttpTypes } from "@medusajs/types"
import { Text } from "@medusajs/ui"

import InteractiveLink from "@modules/common/components/interactive-link"
import ProductPreview from "@modules/products/components/product-preview"

export default async function ProductRail({
  collection,
  region,
}: {
  collection: HttpTypes.StoreCollection
  region: HttpTypes.StoreRegion
}) {
  const {
    response: { products: pricedProducts },
  } = await listProducts({
    regionId: region.id,
    queryParams: {
      collection_id: collection.id,
      fields: "*variants.calculated_price",
    },
  })

  if (!pricedProducts) {
    return null
  }

  return (
    <div className="content-container py-16">
      <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-4 border-b border-brand-lime/20 pb-4">
        <Text className="text-4xl md:text-5xl font-display uppercase tracking-tighter text-white">
          {collection.title}
        </Text>
        <InteractiveLink href={`/collections/${collection.handle}`} className="text-brand-lime hover:text-white transition-colors">
          View all
        </InteractiveLink>
      </div>
      <ul className="grid grid-cols-2 lg:grid-cols-4 gap-6">
        {pricedProducts &&
          pricedProducts.map((product) => (
            <li key={product.id} className="group">
              <ProductPreview product={product} region={region} isFeatured />
            </li>
          ))}
      </ul>
    </div>
  )
}
