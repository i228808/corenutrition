import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, ISalesChannelModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"
import * as fs from "fs"
import * as path from "path"

type ScrapedProduct = {
    name: string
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
    const scService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)
    const remoteLink = container.resolve("remoteLink")

    // 1. Get Default Sales Channel
    const [defaultSC] = await scService.listSalesChannels({ name: "Default Sales Channel" })
    if (!defaultSC) { logger.error("No Default Sales Channel!"); return }
    const scId = defaultSC.id

    // 2. Load Price Map from JSON
    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // Map of slug -> price (in cents)
    const priceMap = new Map<string, number>()
    data.products.forEach(p => {
        const s = slugify(p.name)
        priceMap.set(s, (p.price.current_price || 0) * 100)
    })
    logger.info(`Loaded ${priceMap.size} prices from JSON.`)

    // 3. Iterate ALL Products (Paginated)
    let offset = 0
    const limit = 50
    let totalProcessed = 0
    let updates = 0

    while (true) {
        // Fetch batch (no relations to start, keep it light)
        const products = await productService.listProducts({}, { skip: offset, take: limit, select: ["id", "handle", "status"] })

        if (products.length === 0) break

        logger.info(`Processing batch ${offset} - ${offset + products.length}...`)

        for (const p of products) {
            // A. Publish
            if (p.status !== 'published') {
                await productService.updateProducts(p.id, { status: 'published' })
            }

            // B. Sales Channel Link (Blind Create)
            try {
                await remoteLink.create({
                    [Modules.PRODUCT]: { product_id: p.id },
                    [Modules.SALES_CHANNEL]: { sales_channel_id: scId }
                })
            } catch (ignore) { }

            // C. Price Fix
            // We need variants. Fetch individually to avoid massive join crash?
            // Or fetch batch of variants? Individual is safer for stability.
            const variants = await productService.listProductVariants({ product_id: p.id }, { take: 1, select: ["id"] })

            if (variants.length > 0) {
                const v = variants[0]

                // Determine price
                // Handle might be "creatine-monohydrate-1". Base is "creatine-monohydrate"
                let baseHandle = p.handle
                if (baseHandle.match(/-\d+$/)) {
                    baseHandle = baseHandle.replace(/-\d+$/, "")
                }

                const targetPrice = priceMap.get(baseHandle) || 500000 // Fallback 5000 PKR

                // Link Check
                try {
                    // Create Price Set matching this price
                    const priceSet = await pricingService.createPriceSets({
                        prices: [{ amount: targetPrice, currency_code: "PKR" }]
                    })

                    await remoteLink.create({
                        [Modules.PRODUCT]: { variant_id: v.id },
                        [Modules.PRICING]: { price_set_id: priceSet.id }
                    })
                    updates++
                } catch (e) {
                    // Link exists. Ensure PKR inside.
                    try {
                        const links = await remoteLink.list({
                            [Modules.PRODUCT]: { variant_id: v.id },
                            [Modules.PRICING]: { price_set_id: [] }
                        })
                        if (links.length > 0) {
                            const psId = links[0].link[Modules.PRICING].price_set_id
                            // Blind add price
                            await pricingService.addPrices(psId, [{ amount: targetPrice, currency_code: "PKR" }])
                        }
                    } catch (ign) { }
                }
            }
        }

        offset += limit
        totalProcessed += products.length
    }

    logger.info(`Nuclear Fix Complete. Processed ${totalProcessed} products. New Prices/Links: ${updates}`)
}
