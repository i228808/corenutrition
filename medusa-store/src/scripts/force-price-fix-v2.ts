import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    const DEFAULT_PRICE_AMOUNT = 500000 // 5000 PKR

    // Iterate ALL Products (Paginated)
    let offset = 0
    const limit = 50
    let totalProcessed = 0
    let pricesAdded = 0

    while (true) {
        const products = await productService.listProducts({}, { skip: offset, take: limit, select: ["id", "handle"] })

        if (products.length === 0) break

        logger.info(`Processing batch ${offset} - ${offset + products.length}...`)

        for (const p of products) {
            const variants = await productService.listProductVariants({ product_id: p.id }, { take: 10, select: ["id"] })

            for (const v of variants) {
                // Check Link
                let links = []
                try {
                    links = await remoteLink.list({
                        [Modules.PRODUCT]: { variant_id: v.id },
                        [Modules.PRICING]: { price_set_id: [] }
                    })
                } catch (e) {
                    logger.error(`Error listing links for ${p.handle}: ${e.message}`)
                }

                if (links.length === 0) {
                    // Create a new price set and link
                    try {
                        const priceSet = await pricingService.createPriceSets({
                            prices: [{ amount: DEFAULT_PRICE_AMOUNT, currency_code: "PKR" }]
                        })
                        logger.info(`Created PriceSet ${priceSet.id} for ${p.handle}`)

                        await remoteLink.create({
                            [Modules.PRODUCT]: { variant_id: v.id },
                            [Modules.PRICING]: { price_set_id: priceSet.id }
                        })
                        logger.info(`Linked PriceSet ${priceSet.id} to Variant ${v.id}`)
                        pricesAdded++
                    } catch (e) {
                        // Log the error!
                        logger.error(`FAILED to create/link for ${p.handle} (${v.id}): ${e.message}`)
                    }
                } else {
                    // Already has a price link
                    // logger.info(`${p.handle} already has a price link`)
                }
            }
        }

        offset += limit
        totalProcessed += products.length
    }

    logger.info(`Force Fix Complete. Processed ${totalProcessed} products. Prices Added: ${pricesAdded}`)
}
