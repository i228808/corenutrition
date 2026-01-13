import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)

    // Key product known to be in amino_acids
    const handle = "eaa-hydration-30-servings-by-nutrex-research"

    const [product] = await productService.listProducts({ handle }, { take: 1 })

    if (!product) {
        logger.error(`Product ${handle} not found!`)
        return
    }

    logger.info(`Found product: ${product.id}`)

    // Check prices via pricing service
    // Medusa 2.0 Pricing Module links prices to price sets, and price sets to products.
    // We need to find the price set for this product.
    // Usually via RemoteLink or just querying PricingModule if we have the ID.
    // But Pricing Module doesn't know Product ID directly.

    // We need to resolve the link: Product -> PriceSet
    const remoteLink = container.resolve("remoteLink")

    const links = await remoteLink.list({
        [Modules.PRODUCT]: { product_id: product.id },
        [Modules.PRICING]: { price_set_id: [] }
    })

    if (links.length === 0) {
        logger.error("No PriceSet linked to product!")
        return
    }

    const priceSetId = links[0].link[Modules.PRICING].price_set_id
    logger.info(`Found PriceSet: ${priceSetId}`)

    const priceSet = await pricingService.retrieve(priceSetId, {
        relations: ["prices"]
    })

    if (!priceSet) {
        logger.error("PriceSet not found in Pricing Module!")
        return
    }

    logger.info("Prices found:")
    for (const p of priceSet.prices) {
        logger.info(` - Currency: ${p.currency_code}, Amount: ${p.amount}`)
    }
}
