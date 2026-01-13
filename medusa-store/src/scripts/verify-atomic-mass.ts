import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IRemoteLink, IPricingModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    // Search for "Atomic Mass"
    const [product] = await productService.listProducts({ q: "Atomic" }, { take: 1, select: ["id", "handle", "title"], relations: ["variants"] })

    if (!product) {
        logger.error("Atomic Mass not found!")
        return
    }
    logger.info(`Product: ${product.title} (${product.handle})`)

    if (!product.variants || product.variants.length === 0) {
        logger.warn(" - No Variants")
        return
    }

    const vId = product.variants[0].id
    logger.info(` - Variant ID: ${vId}`)

    // Check Link
    const links = await remoteLink.list({
        [Modules.PRODUCT]: { variant_id: vId },
        [Modules.PRICING]: { price_set_id: [] }
    })

    if (links.length === 0) {
        logger.warn(" - NO PRICE LINK FOUND")
    } else {
        const psId = links[0].link[Modules.PRICING].price_set_id
        logger.info(` - Price Set ID: ${psId}`)

        try {
            const ps = await pricingService.retrievePriceSet(psId, { relations: ["prices"] })
            const prices = ps.prices.map(pr => `${pr.currency_code}: ${pr.amount}`).join(", ")
            logger.info(` - Prices: ${prices}`)
        } catch (e) {
            logger.error(` - Failed to retrieve price set: ${e.message}`)
        }
    }
}
