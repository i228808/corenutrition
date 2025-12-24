
import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, ISalesChannelModuleService } from "@medusajs/types"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const salesChannelService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    // 1. Get Default Sales Channel
    const [defaultSC] = await salesChannelService.listSalesChannels({ name: "Default Sales Channel" }, { take: 1 })

    if (!defaultSC) {
        logger.error("Default Sales Channel NOT found! Creating...")
        // If missing, we could create it, but usually it exists.
        return
    }

    logger.info(`Target Sales Channel: ${defaultSC.name} (${defaultSC.id})`)

    // 2. Get All Products
    const products = await productService.listProducts({}, { select: ["id", "handle"] })
    logger.info(`Found ${products.length} products. Linking...`)

    // 3. Link
    const links = products.map(p => ({
        [Modules.PRODUCT]: { product_id: p.id },
        [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
    }))

    // Link in batches
    const chunk = 50
    for (let i = 0; i < links.length; i += chunk) {
        const batch = links.slice(i, i + chunk)
        await remoteLink.create(batch)
        logger.info(`Linked ${Math.min(i + chunk, links.length)}/${links.length}`)
    }

    logger.info("Done linking Sales Channels.")
}
