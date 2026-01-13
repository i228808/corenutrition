import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, ISalesChannelModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const salesChannelService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink: IRemoteLink = container.resolve("remoteLink")

    const [defaultSc] = await salesChannelService.listSalesChannels({ name: "Default Sales Channel" })

    if (!defaultSc) {
        logger.error("Default Sales Channel not found!")
        return
    }

    logger.info(`Default SC: ${defaultSc.id} (${defaultSc.name})`)

    // Key product known to be in amino_acids
    const handle = "eaa-hydration-30-servings-by-nutrex-research"

    const [product] = await productService.listProducts({ handle }, { take: 1 })

    if (!product) {
        logger.error(`Product ${handle} not found!`)
        return
    }

    logger.info(`Found product: ${product.id}`)

    const links = await remoteLink.list({
        [Modules.PRODUCT]: { product_id: product.id },
        [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSc.id }
    })

    const isLinked = links.length > 0
    logger.info(`Product ${handle}: Linked to Default SC? ${isLinked}`)

    if (!isLinked) {
        logger.info("Product is NOT linked. We need to fix this.")
    }
}
