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
        // Fetch batch (no relations for speed)
        const products = await productService.listProducts({}, { skip: offset, take: limit, select: ["id", "handle"] })

        if (products.length === 0) break

        logger.info(`Processing batch ${offset} - ${offset + products.length}...`)

        for (const p of products) {
            // Fetch variants for product
            const variants = await productService.listProductVariants({ product_id: p.id }, { take: 10, select: ["id"] })

            for (const v of variants) {
                let hasPriceLink = false

                // Check Link
                try {
                    const links = await remoteLink.list({
                        [Modules.PRODUCT]: { variant_id: v.id },
                        [Modules.PRICING]: { price_set_id: [] }
                    })
                    if (links.length > 0) {
                        hasPriceLink = true
                    }
                } catch (e) {
                    // Error during list - may still need to add
                }

                if (!hasPriceLink) {
                    // Create a new price set and link
                    try {
                        const priceSet = await pricingService.createPriceSets({
                            prices: [{ amount: DEFAULT_PRICE_AMOUNT, currency_code: "PKR" }]
                        })

                        await remoteLink.create({
                            [Modules.PRODUCT]: { variant_id: v.id },
                            [Modules.PRICING]: { price_set_id: priceSet.id }
                        })
                        pricesAdded++
                    } catch (e) {
                        // Ignore - might already exist or other constraint
                    }
                }
            }
        }

        offset += limit
        totalProcessed += products.length
    }

    logger.info(`Universal Fix Complete. Processed ${totalProcessed} products. Prices Added: ${pricesAdded}`)
}
