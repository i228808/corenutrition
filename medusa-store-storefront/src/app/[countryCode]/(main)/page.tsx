import { Metadata } from "next"

import FeaturedProducts from "@modules/home/components/featured-products"
import Hero from "@modules/home/components/hero"
import Marquee from "@components/common/Marquee"
import FeaturedCategories from "@modules/home/components/featured-categories"
import { listCollections } from "@lib/data/collections"
import { listCategories } from "@lib/data/categories"
import { getRegion } from "@lib/data/regions"

export const metadata: Metadata = {
  title: "CoreNutritionPK | Elite Supplements",
  description: "Premium supplements engineered for high performance.",
}

export default async function Home(props: {
  params: Promise<{ countryCode: string }>
}) {
  const params = await props.params

  const { countryCode } = params

  const region = await getRegion(countryCode)

  const { collections } = await listCollections({
    fields: "id, handle, title",
  })

  const categories = await listCategories()

  if (!collections || !region) {
    return null
  }

  return (
    <>
      <Hero />
      <Marquee />
      <div className="bg-brand-black min-h-screen">
        <FeaturedCategories categories={categories} />
        <div className="py-24">
          <ul className="flex flex-col gap-x-6">
            <FeaturedProducts collections={collections} region={region} />
          </ul>
        </div>
      </div>
    </>
  )
}
