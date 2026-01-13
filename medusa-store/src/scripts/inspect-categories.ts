import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    const handles = ["performance", "amino_acids"]

    // Get all categories first (small list)
    const categories = await productService.listProductCategories({}, { take: 100, select: ["id", "name", "handle"] })

    for (const handle of handles) {
        const category = categories.find(c => c.handle === handle)

        if (!category) {
            logger.info(`Category '${handle}' not found!`)
            continue
        }

        logger.info(`Category: ${category.name} (${category.handle}) [ID: ${category.id}]`)

        // Check children
        const children = await productService.listProductCategories({ parent_category_id: category.id }, { select: ["name", "handle"] })
        logger.info(` - Children Count: ${children.length}`)
        children.forEach(c => logger.info(`   - Child: ${c.name} (${c.handle})`))

        // Count products
        const [_, count] = await productService.listAndCountProducts({ category_id: [category.id] })
        logger.info(` - Product Linked Count: ${count}`)
    }
}
