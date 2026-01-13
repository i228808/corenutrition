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

    // 1. Get Sales Channel
    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })
    if (!defaultSC) { logger.error("Default Sales Channel not found"); return }

    // 2. Load Source Data
    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // Map of Slug -> Price
    const priceMap = new Map<string, number>()
    data.products.forEach(p => {
        const slug = slugify(p.name)
        // Store as base unit (args uses cents usually, but let's check input)
        // Seed used (price * 100), so we do same
        priceMap.set(slug, (p.price.current_price || 0) * 100)
    })

    const categoriesToFix = ["amino_acids", "performance", "protein_powder", "weight_loss", "weight_gainers", "vitamins_minerals"]

    for (const handle of categoriesToFix) {
        logger.info(`Fixing Category: ${handle}`)
        const [category] = await productService.listProductCategories({ handle }, { select: ["id"] })
        if (!category) { logger.warn(`Skipping missing category ${handle}`); continue }

        // Get Products (Iterate all)
        const [products, count] = await productService.listAndCountProducts({ category_id: [category.id] }, { take: 1000, select: ["id", "handle", "status", "title"] })
        logger.info(` - Found ${count} products.`)

        for (const p of products) {
            // A. Fix Status
            if (p.status !== 'published') {
                await productService.updateProducts(p.id, { status: 'published' })
            }

            // B. Fix Sales Channel Link
            try {
                // Check first to verify, avoiding error log spam if possible, BUT check simple
                const scLinks = await remoteLink.list({
                    [Modules.PRODUCT]: { product_id: p.id },
                    [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
                })
                if (scLinks.length === 0) {
                    await remoteLink.create({
                        [Modules.PRODUCT]: { product_id: p.id },
                        [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
                    })
                    // logger.info(`   - Linked ${p.handle} to SC`)
                }
            } catch (e) {
                // Try create blind if list failed? No, just create blind might be better
                try {
                    await remoteLink.create({
                        [Modules.PRODUCT]: { product_id: p.id },
                        [Modules.SALES_CHANNEL]: { sales_channel_id: defaultSC.id }
                    })
                } catch (ignore) { }
            }

            // C. Fix Prices
            // Need variants
            const ProductWithVariants = await productService.retrieveProduct(p.id, { relations: ["variants"] })
            const variants = ProductWithVariants.variants

            if (!variants || variants.length === 0) {
                logger.warn(`   - Product ${p.handle} has NO VARIANTS`)
                continue
            }

            const variant = variants[0]

            // Check Price Link
            let priceSetId: string | null = null

            const priceLinks = await remoteLink.list({
                [Modules.PRODUCT]: { variant_id: variant.id },
                [Modules.PRICING]: { price_set_id: [] } // just get it
            })

            if (priceLinks.length > 0) {
                priceSetId = priceLinks[0].link[Modules.PRICING].price_set_id
            } else {
                // Create Price Set
                const targetPrice = priceMap.get(p.handle) || 500000 // Default 5000 PKR if missing map
                const priceSet = await pricingService.createPriceSets({
                    prices: [{ amount: targetPrice, currency_code: "PKR" }]
                })
                priceSetId = priceSet.id

                await remoteLink.create({
                    [Modules.PRODUCT]: { variant_id: variant.id },
                    [Modules.PRICING]: { price_set_id: priceSetId }
                })
                logger.info(`   - Created Price Set for ${p.handle}`)
            }

            // Ensure PKR Price exists in the set
            if (priceSetId) {
                const priceSet = await pricingService.retrievePriceSet(priceSetId, { relations: ["prices"] })
                const hasPKR = priceSet.prices.some(pr => pr.currency_code === "PKR")

                if (!hasPKR) {
                    const targetPrice = priceMap.get(p.handle) || 500000
                    await pricingService.addPrices(priceSetId, [{ amount: targetPrice, currency_code: "PKR" }])
                    logger.info(`   - Added PKR price to ${p.handle}`)
                }
            }
        }
    }
    logger.info("Fix complete.")
}
