import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    const handle = "protonic_supplements"
    const [category] = await productService.listProductCategories({ handle }, { select: ["id", "name"] })

    if (!category) {
        logger.info(`Category '${handle}' not found.`)
        return
    }

    logger.info(`Deleting category: ${category.name} (${category.id})`)
    await productService.deleteProductCategories([category.id])
    logger.info("Category deleted.")
}
