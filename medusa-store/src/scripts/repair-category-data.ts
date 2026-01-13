import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, ISalesChannelModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"
import * as fs from "fs"
import * as path from "path"

type ScrapedProduct = {
    url: string
    name: string
    price: {
        current_price: number | null
    }
    category: string
    sku?: string
}

type ScrapedData = {
    products: ScrapedProduct[]
}

function slugify(text: string) {
    return text.toString().toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-')
}

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const scService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    // Get Default Sales Channel
    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })
    if (!defaultSC) { logger.error("No Default Sales Channel!"); return }

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    const targets = data.products.filter(p => p.category === "amino_acids" || p.category === "performance")
    logger.info(`Processing ${targets.length} products...`)

    for (const p of targets) {
        let handle = slugify(p.name)
        const [product] = await productService.listProducts({ handle }, { take: 1, relations: ["variants"] })

        if (!product) {
            // If missing, we skip for now (or could create, but focus is repair)
            logger.warn(`Product ${handle} missing. Skipping.`)
            continue
        }

        // 1. Ensure Published
        if (product.status !== 'published') {
            await productService.updateProducts(product.id, { status: 'published' })
            logger.info(`Published ${handle}`)
        }

        // 2. Ensure Sales Channel Link
        // (Remote link check for SC)
        const scLinks = await remoteLink.list({
            [Modules.PRODUCT]: { product_id: product.id },
            [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
        })
        if (scLinks.length === 0) {
            await remoteLink.create({
                [Modules.PRODUCT]: { product_id: product.id },
                [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
            })
            logger.info(`Linked ${handle} to Sales Channel`)
        }

        // 3. Ensure Price
        if (product.variants && product.variants.length > 0) {
            const variantId = product.variants[0].id
            const priceLinks = await remoteLink.list({
                [Modules.PRODUCT]: { variant_id: variantId },
                [Modules.PRICING]: { price_set_id: [] }
            })

            let priceSetId: string
            if (priceLinks.length === 0) {
                // Create Price Set
                const priceSet = await pricingService.createPriceSets({
                    prices: [{ amount: (p.price.current_price || 0) * 100, currency_code: "PKR" }]
                })
                priceSetId = priceSet.id
                await remoteLink.create({
                    [Modules.PRODUCT]: { variant_id: variantId },
                    [Modules.PRICING]: { price_set_id: priceSetId }
                })
                logger.info(`Created Price Set for ${handle}`)
            } else {
                priceSetId = priceLinks[0].link[Modules.PRICING].price_set_id

                // Check if Price exists
                const priceSet = await pricingService.retrievePriceSet(priceSetId, { relations: ["prices"] })
                const hasPKR = priceSet.prices?.some(pr => pr.currency_code === "PKR")

                if (!hasPKR) {
                    await pricingService.addPrices(priceSetId, [{ amount: (p.price.current_price || 0) * 100, currency_code: "PKR" }])
                    logger.info(`Added PKR price to ${handle}`)
                }
            }
        }
    }
    logger.info("Repair complete.")
}
