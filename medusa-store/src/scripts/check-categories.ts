import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    logger.info("Checking category counts...")

    // Get categories without relations first, just checking IDs/Names
    const categories = await productService.listProductCategories({}, { take: 100 })

    logger.info(`Found ${categories.length} categories.`)

    for (const cat of categories) {
        // Count products for this category
        // We use listProducts with category_id filter
        const [products, count] = await productService.listAndCountProducts({
            category_id: [cat.id]
        }, { take: 0 }) // Take 0 just to get count if possible, otherwise we rely on count returned

        logger.info(`Category: ${cat.name || cat.id} (Handle: ${cat.handle}) - Products: ${count}`)
    }
}
