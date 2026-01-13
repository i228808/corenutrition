import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    const handle = "weight_gainers"
    const [category] = await productService.listProductCategories({ handle }, { select: ["id"] })

    if (!category) {
        logger.error(`Category ${handle} not found!`)
        return
    }

    const products = await productService.listProducts({ category_id: [category.id] }, { take: 3, select: ["id", "title", "handle"], relations: ["variants"] })

    logger.info(`Found ${products.length} products in ${handle}`)

    for (const p of products) {
        logger.info(`Product: ${p.title} (${p.handle})`)
        const variants = await productService.listProductVariants({ product_id: p.id }, { take: 1, select: ["id"] })

        if (variants.length === 0) {
            logger.warn(` - No variants!`)
            continue
        }

        const v = variants[0]
        const links = await remoteLink.list({
            [Modules.PRODUCT]: { variant_id: v.id },
            [Modules.PRICING]: { price_set_id: [] }
        })

        if (links.length === 0) {
            logger.warn(` - No PriceSet linked!`)
            continue
        }

        const psId = links[0].link[Modules.PRICING].price_set_id
        const ps = await pricingService.retrievePriceSet(psId, { relations: ["prices"] })

        const prices = ps.prices.map(pr => `${pr.currency_code}: ${pr.amount}`).join(", ")
        logger.info(` - Prices: ${prices}`)
    }
}
