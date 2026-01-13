import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const remoteLink = container.resolve("remoteLink")

    // Get Isopure
    const [product] = await productService.listProducts({ q: "Isopure" }, { take: 1, select: ["id", "handle", "title"], relations: ["variants"] })

    if (!product) {
        logger.error("Isopure not found!")
        return
    }
    logger.info(`Product: ${product.title} (${product.handle})`)

    if (!product.variants || product.variants.length === 0) {
        logger.warn(" - No Variants")
        return
    }

    const vId = product.variants[0].id
    logger.info(` - Variant ID: ${vId}`)

    // DEBUG: Print raw remoteLink list result
    try {
        const links = await remoteLink.list({
            [Modules.PRODUCT]: { variant_id: vId },
            [Modules.PRICING]: { price_set_id: [] }
        })
        logger.info(` - Links Count: ${links.length}`)
        logger.info(` - Links Raw: ${JSON.stringify(links, null, 2)}`)
    } catch (e) {
        logger.error(` - remoteLink.list error: ${e.message}`)
    }
}
