import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const remoteLink = container.resolve("remoteLink")

    // Find any product in Amino Acids
    const [category] = await productService.listProductCategories({ handle: 'amino_acids' }, { select: ["id"] })
    const [products] = await productService.listProducts({ category_id: [category.id] }, { take: 1, select: ["id", "handle", "status"] })

    if (products.length === 0) {
        logger.error("No products in amino_acids category!")
        return
    }
    const p = products[0]
    logger.info(`Checking Product: ${p.handle} (${p.status})`)

    const scLinks = await remoteLink.list({
        [Modules.PRODUCT]: { product_id: p.id },
        [Modules.SALES_CHANNEL]: { sales_channel_id: [] }
    })
    logger.info(`SC Links: ${scLinks.length}`)

    const variants = await productService.listProductVariants({ product_id: p.id }, { take: 1, select: ["id"] })
    if (variants.length > 0) {
        const priceLinks = await remoteLink.list({
            [Modules.PRODUCT]: { variant_id: variants[0].id },
            [Modules.PRICING]: { price_set_id: [] }
        })
        logger.info(`Price Links: ${priceLinks.length}`)
    }
}
