import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    // Select specific fields to ensure they are retrieved
    const categories = await productService.listProductCategories({}, {
        take: 100,
        select: ["id", "name", "handle", "is_active"]
    })

    console.log("--- CATEGORY DUMP ---")
    for (const cat of categories) {
        console.log(JSON.stringify(cat))
    }
    console.log("---------------------")
}
