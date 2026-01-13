import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink, ISalesChannelModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const scService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    const handle = "amino_acids"
    const [category] = await productService.listProductCategories({ handle }, { select: ["id"] })

    // Get 5 products
    const products = await productService.listProducts({ category_id: [category.id] }, { take: 5, relations: ["variants"] })
    logger.info(`Inspecting ${products.length} products in ${handle}...`)

    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })

    for (const p of products) {
        logger.info(`--- Product: ${p.title} (${p.id}) ---`)
        logger.info(`Status: ${p.status}`)

        // Check SC
        const scLinks = await remoteLink.list({
            [Modules.PRODUCT]: { product_id: p.id },
            [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
        })
        logger.info(`Valid SC Link: ${scLinks.length > 0}`)

        // Check Price
        if (p.variants.length > 0) {
            const v = p.variants[0]
            const priceLinks = await remoteLink.list({
                [Modules.PRODUCT]: { variant_id: v.id },
                [Modules.PRICING]: { price_set_id: [] }
            })
            if (priceLinks.length === 0) {
                logger.info(`Price Link: MISSING`)
            } else {
                const psId = priceLinks[0].link[Modules.PRICING].price_set_id
                const ps = await pricingService.retrievePriceSet(psId, { relations: ["prices"] })
                const pkr = ps.prices.find(pr => pr.currency_code === "PKR")
                logger.info(`Price Link: YES. Has PKR: ${!!pkr} (${pkr?.amount})`)
            }
        } else {
            logger.info("Variants: NONE")
        }
    }
}
