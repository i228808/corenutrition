import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, ISalesChannelModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const scService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    // 1. Get Default Sales Channel
    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })
    if (!defaultSC) { logger.error("No Default Sales Channel!"); return }
    logger.info(`Target Sales Channel: ${defaultSC.name} (${defaultSC.id})`)

    const handles = ["amino_acids", "performance"]

    for (const handle of handles) {
        logger.info(`Processing category: ${handle}`)
        const [category] = await productService.listProductCategories({ handle }, { select: ["id"] })
        if (!category) { logger.warn(`Category ${handle} not found`); continue }

        // Get all products in category
        // We use take: 1000 to be sure we get them all. Pagination if needed.
        const [products, count] = await productService.listAndCountProducts({ category_id: [category.id] }, { take: 1000, select: ["id", "title"] })
        logger.info(`Found ${count} products in ${handle}`)

        // Link each to Sales Channel
        let linkedCount = 0
        let alreadyLinkedCount = 0
        let errors = 0

        for (const p of products) {
            try {
                // Try to create the link. If it exists, it might throw, or we can check first.
                // Checking is safer to avoid error noise.
                const links = await remoteLink.list({
                    [Modules.PRODUCT]: { product_id: p.id },
                    [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
                })

                if (links.length === 0) {
                    await remoteLink.create({
                        [Modules.PRODUCT]: { product_id: p.id },
                        [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
                    })
                    linkedCount++
                } else {
                    alreadyLinkedCount++
                }
            } catch (e) {
                // If checking failed or creating failed (race condition?)
                // logger.error(`Failed to link product ${p.id}: ${e.message}`)
                errors++
            }
        }
        logger.info(`Result for ${handle}: Linked ${linkedCount}, Already Linked ${alreadyLinkedCount}, Errors ${errors}`)
    }
}
