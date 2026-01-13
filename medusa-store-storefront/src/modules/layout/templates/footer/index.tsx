import { listCategories } from "@lib/data/categories"
import { listCollections } from "@lib/data/collections"
import { Text, clx } from "@medusajs/ui"

import LocalizedClientLink from "@modules/common/components/localized-client-link"
import AnimatedLogo from "@components/common/AnimatedLogo"

export default async function Footer() {
  const { collections } = await listCollections({
    fields: "*products",
  })
  const productCategories = await listCategories()

  return (
    <footer className="border-t border-brand-dark bg-brand-black w-full text-brand-grey">
      <div className="content-container flex flex-col w-full">
        <div className="flex flex-col gap-y-6 xsmall:flex-row items-start justify-between py-20">
          <div>
            <LocalizedClientLink
              href="/"
              className="txt-compact-xlarge-plus text-brand-white hover:text-brand-lime uppercase transition-colors"
            >
              <AnimatedLogo />
            </LocalizedClientLink>
          </div>
          <div className="text-small-regular gap-10 md:gap-x-16 grid grid-cols-2 sm:grid-cols-3">
            {productCategories && productCategories?.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus text-brand-white uppercase tracking-wider font-display">
                  Categories
                </span>
                <ul
                  className="grid grid-cols-1 gap-2"
                  data-testid="footer-categories"
                >
                  {productCategories
                    ?.filter((c) => !c.parent_category)
                    .map((c) => {
                      const children =
                        c.category_children?.map((child) => ({
                          name: child.name,
                          handle: child.handle,
                          id: child.id,
                        })) || null

                      return (
                        <li
                          className="flex flex-col gap-2"
                          key={c.id}
                        >
                          <LocalizedClientLink
                            className={clx(
                              "hover:text-brand-lime transition-colors",
                              children && "txt-small-plus"
                            )}
                            href={`/categories/${c.handle}`}
                            data-testid="category-link"
                          >
                            {c.name}
                          </LocalizedClientLink>
                          {children && (
                            <ul className="grid grid-cols-1 ml-3 gap-2">
                              {children &&
                                children.map((child) => (
                                  <li key={child.id}>
                                    <LocalizedClientLink
                                      className="hover:text-brand-lime transition-colors"
                                      href={`/categories/${child.handle}`}
                                      data-testid="category-link"
                                    >
                                      {child.name}
                                    </LocalizedClientLink>
                                  </li>
                                ))}
                            </ul>
                          )}
                        </li>
                      )
                    })}
                </ul>
              </div>
            )}
            {collections && collections.length > 0 && (
              <div className="flex flex-col gap-y-2">
                <span className="txt-small-plus text-brand-white uppercase tracking-wider font-display">
                  Collections
                </span>
                <ul
                  className={clx(
                    "grid grid-cols-1 gap-2",
                    {
                      "grid-cols-2": (collections?.length || 0) > 3,
                    }
                  )}
                >
                  {collections?.slice(0, 6).map((c) => (
                    <li key={c.id}>
                      <LocalizedClientLink
                        className="hover:text-brand-lime transition-colors"
                        href={`/collections/${c.handle}`}
                      >
                        {c.title}
                      </LocalizedClientLink>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* Newsletter Section - New Innovation */}
        <div className="flex flex-col md:flex-row items-center justify-between border-t border-brand-dark py-12 gap-8">
          <div className="flex flex-col gap-2">
            <Text className="text-3xl font-display uppercase tracking-widest text-white">Join the Elite</Text>
            <Text className="text-brand-grey">Unlock exclusive access to drops and training tips.</Text>
          </div>
          <div className="w-full max-w-md relative">
            <input
              type="email"
              placeholder="ENTER YOUR EMAIL"
              className="w-full bg-brand-surface border-b border-brand-grey/50 text-white px-4 py-3 focus:outline-none focus:border-brand-lime transition-colors placeholder:text-brand-grey/50 tracking-wider font-display uppercase"
            />
            <button className="absolute right-0 top-0 bottom-0 text-brand-lime hover:text-white uppercase font-bold tracking-widest px-4 transition-colors">
              Subscribe
            </button>
          </div>
        </div>

        <div className="flex w-full mb-16 justify-between text-brand-grey border-t border-brand-dark pt-8">
          <Text className="txt-compact-small font-display tracking-wide">
            © {new Date().getFullYear()} CoreNutritionPK. All rights reserved.
          </Text>
        </div>
      </div>
    </footer>
  )
}
