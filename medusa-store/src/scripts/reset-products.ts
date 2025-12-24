import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    logger.info("Listing all products...")
    const products = await productService.listProducts({}, { take: 10000 })

    if (products.length === 0) {
        logger.info("No products found to delete.")
        return
    }

    logger.info(`Found ${products.length} products. Deleting...`)

    // Delete in chunks to avoid timeout/memory issues if many
    const chunk = 100
    for (let i = 0; i < products.length; i += chunk) {
        const batch = products.slice(i, i + chunk)
        const ids = batch.map(p => p.id)
        await productService.deleteProducts(ids)
        logger.info(`Deleted ${Math.min(i + chunk, products.length)}/${products.length}`)
    }

    logger.info("All products deleted.")
}
