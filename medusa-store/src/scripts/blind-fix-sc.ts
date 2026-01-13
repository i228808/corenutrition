import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, ISalesChannelModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const scService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })
    if (!defaultSC) { logger.error("No Default Sales Channel!"); return }
    const scId = defaultSC.id

    const categoriesToFix = ["amino_acids", "performance", "protein_powder", "weight_loss", "weight_gainers", "vitamins_minerals"]

    for (const handle of categoriesToFix) {
        logger.info(`Processing ${handle}`)
        const [category] = await productService.listProductCategories({ handle }, { select: ["id"] })
        if (!category) continue

        // Get IDs only, minimal overhead
        const [products, count] = await productService.listAndCountProducts({ category_id: [category.id] }, { take: 1000, select: ["id", "status"] })
        logger.info(` - Found ${count} products`)

        for (const p of products) {
            // 1. Publish
            if (p.status !== 'published') {
                await productService.updateProducts(p.id, { status: 'published' })
            }

            // 2. Link SC (Blind Create)
            try {
                await remoteLink.create({
                    [Modules.PRODUCT]: { product_id: p.id },
                    [Modules.SALES_CHANNEL]: { sales_channel_id: scId }
                })
            } catch (e) {
                // Ignore "already exists" or other errors
                // We assume failure means linked or constraint violation which is fine
            }
        }
    }
    logger.info("Sales Channel Fix Complete")
}
