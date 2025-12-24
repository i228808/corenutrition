import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    const products = await productService.listProducts({}, { take: 5 })

    if (products.length === 0) {
        logger.warn("DATABASE IS EMPTY! No products found.")
    } else {
        logger.info(`Found ${products.length} products (sample):`)
        products.forEach(p => logger.info(` - ${p.title} (${p.handle})`))
    }
}
