import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    const handle = "amino_acids"

    // 1. Get Category ID
    const categories = await productService.listProductCategories({ handle }, { select: ["id"] })
    if (categories.length === 0) { logger.error("Category not found"); return }
    const categoryId = categories[0].id

    // 2. Get Products (just IDs first to be safe, or direct list)
    // listProducts handles relations better than listAndCount sometimes in script contexts
    const products = await productService.listProducts({ category_id: [categoryId] }, { take: 50, select: ["id", "title"] })

    logger.info(`Found ${products.length} products (limit 50).`)

    for (const p of products) {
        // Fetch variants for this product
        const variants = await productService.listProductVariants({ product_id: p.id }, { take: 1, select: ["id"] })

        if (variants.length === 0) {
            logger.warn(`Product ${p.title} has NO VARIANTS!`)
            continue
        }

        const variantId = variants[0].id

        // Resolve PriceSet
        const links = await remoteLink.list({
            [Modules.PRODUCT]: { variant_id: variantId },
            [Modules.PRICING]: { price_set_id: [] }
        })

        if (links.length === 0) {
            logger.warn(`Product ${p.title} has NO LINKED PRICE SET!`)
            continue
        }

        const priceSetId = links[0].link[Modules.PRICING].price_set_id
        const priceSet = await pricingService.retrievePriceSet(priceSetId, { relations: ["prices"] })

        const pkrPrice = priceSet.prices.find(pr => pr.currency_code === "PKR")

        if (!pkrPrice) {
            logger.warn(`Product ${p.title} has PriceSet but NO PKR PRICE!`)
        }
    }
    logger.info("Audit complete.")
}
