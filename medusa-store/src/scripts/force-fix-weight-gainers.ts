import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"
import * as fs from "fs"
import * as path from "path"

type ScrapedProduct = {
    name: string
    category: string
    price: {
        current_price: number | null
    }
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
    const remoteLink = container.resolve("remoteLink")

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // Filter specifically for weight gainers
    const targets = data.products.filter(p => p.category === "weight_gainers")
    logger.info(`Processing ${targets.length} Weight Gainers...`)

    for (const p of targets) {
        let handle = slugify(p.name)

        try {
            // Find product by handle (Safe lookup)
            const [product] = await productService.listProducts({ handle }, { take: 1, select: ["id"], relations: ["variants"] })

            if (!product) {
                // logger.warn(`Product ${handle} not found.`)
                continue
            }
            // logger.info(`Found ${handle}`)

            if (!product.variants || product.variants.length === 0) continue

            const vId = product.variants[0].id
            const priceAmount = (p.price.current_price || 0) * 100 || 500000

            // Check Link (Try/Catch the list if unstable)
            let priceSetId: string | null = null

            try {
                const links = await remoteLink.list({
                    [Modules.PRODUCT]: { variant_id: vId },
                    [Modules.PRICING]: { price_set_id: [] }
                })
                if (links.length > 0) {
                    priceSetId = links[0].link[Modules.PRICING].price_set_id
                }
            } catch (e) {
                // logger.error(`Link check failed for ${handle}`)
            }

            if (priceSetId) {
                // Determine if price exists? Just add it blindly (upsert logic if possible? No, addPrices adds)
                // If we add PK price and it exists, it might error or ignore. 
                // Better to try adding.
                try {
                    await pricingService.addPrices(priceSetId, [{ amount: priceAmount, currency_code: "PKR" }])
                    // logger.info(` - Added Price to existing set`)
                } catch (e) {
                    // Ignore "duplicate" error
                }
            } else {
                // Create New
                try {
                    const priceSet = await pricingService.createPriceSets({
                        prices: [{ amount: priceAmount, currency_code: "PKR" }]
                    })
                    await remoteLink.create({
                        [Modules.PRODUCT]: { variant_id: vId },
                        [Modules.PRICING]: { price_set_id: priceSet.id }
                    })
                    logger.info(` - CREATED PriceSet for ${handle}`)
                } catch (e) {
                    logger.error(` - Failed create/link for ${handle}: ${e.message}`)
                }
            }

        } catch (e) {
            logger.error(`Error processing ${handle}: ${e.message}`)
        }
    }
    logger.info("Weight Gainer Fix Complete")
}
