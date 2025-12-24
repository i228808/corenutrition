import { ExecArgs } from "@medusajs/framework/types"
import { IProductModuleService, IPricingModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"
import * as fs from "fs"
import * as path from "path"

type ScrapedProduct = {
    url: string
    name: string
    price: {
        original_price: number | null
        current_price: number | null
        currency: string
    }
    description: string
    images: string[]
    category: string
    sku?: string
    in_stock: boolean
}

function slugify(text: string) {
    return text
        .toString()
        .toLowerCase()
        .trim()
        .replace(/\s+/g, '-')
        .replace(/[^\w\-]+/g, '')
        .replace(/\-\-+/g, '-')
}

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve("product") // Use string key
    const pricingService: IPricingModuleService = container.resolve("pricing") // Use string key
    const remoteLink = container.resolve("remoteLink")
    const remoteQuery = container.resolve("remoteQuery")

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    if (!fs.existsSync(productsFilePath)) {
        logger.error(`Products file not found at: ${productsFilePath}`)
        return
    }

    const data = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))
    logger.info(`Loaded ${data.products.length} products from JSON.`)

    try {
        // 1. Fetch current state of the world to minimize DB hits in loop
        logger.info("Fetching existing products tree from Medusa...")
        const query = {
            product: {
                fields: ["id", "handle", "title"],
                variants: {
                    fields: ["id", "sku"],
                    price_set: {
                        fields: ["id"],
                        prices: {
                            fields: ["amount", "currency_code"]
                        }
                    }
                }
            }
        }

        // Fetch in batches (though 217 is small enough for one go, let's be safe)
        const { rows: dbProducts } = await remoteQuery(query)

        // Create a lookup map: handle -> DB Product
        const dbProductMap = new Map(dbProducts.map((p: any) => [p.handle, p]))

        logger.info(`Found ${dbProductMap.size} products in DB.`)

        const usedHandles = new Set<string>()

        for (let i = 0; i < data.products.length; i++) {
            const p = data.products[i] as ScrapedProduct
            let handle = slugify(p.name)

            if (usedHandles.has(handle)) {
                handle = `${handle}-${i}`
            }
            usedHandles.add(handle)

            const targetPrice = (p.price.current_price || 0) * 100
            const dbProduct = dbProductMap.get(handle)

            if (!dbProduct) {
                logger.warn(`Product ${handle} not found in DB! Skipping. (Run seed-products.ts first if missing)`)
                continue
            }

            logger.info(`Checking ${p.name} (${handle})...`)

            let variantId: string

            // Check Variants
            if (dbProduct.variants && dbProduct.variants.length > 0) {
                variantId = dbProduct.variants[0].id
            } else {
                logger.info(`  No variants found. Creating Default...`)
                // Check options via service as remoteQuery might not show if empty
                const prodWithOptions = await productService.retrieveProduct(dbProduct.id, { relations: ["options"] })
                let optionId = prodWithOptions.options?.find(o => o.title === "Default Option")?.id

                if (!optionId) {
                    const createdOptions = await productService.createProductOptions(dbProduct.id, [
                        { title: "Default Option", values: ["Default"] }
                    ])
                    optionId = createdOptions[0].id
                }

                const [variant] = await productService.createProductVariants(dbProduct.id, [
                    {
                        title: "Default Variant",
                        options: { "Default Option": "Default" },
                        manage_inventory: false,
                    }
                ])
                variantId = variant.id

                // Update local object to reflect change (simplistic)
                dbProduct.variants = [{ id: variantId }]
            }

            // Check Prices
            // We look at the FIRST variant's prices (since we usually have 1 variant)
            const variant = dbProduct.variants && dbProduct.variants.find((v: any) => v.id === variantId)

            // Use the query result for price check
            const priceSet = variant?.price_set

            let priceSetId = priceSet?.id

            if (!priceSetId) {
                logger.info(`  Variant ${variantId} has no PriceSet. Creating...`)
                const newPriceSet = await pricingService.createPriceSets({
                    prices: [
                        {
                            amount: targetPrice,
                            currency_code: "PKR",
                        }
                    ]
                })
                priceSetId = newPriceSet.id

                // Link
                await remoteLink.create({
                    product: { variant_id: variantId },
                    pricing: { price_set_id: priceSetId }
                })
                logger.info(`  Created and Linked PriceSet.`)
            } else {
                // PriceSet exists, check actual prices inside
                const prices = priceSet.prices || []
                const hasPKR = prices.some((pr: any) => pr.currency_code === "PKR")

                if (!hasPKR) {
                    logger.info(`  PriceSet exists but no PKR. Adding price...`)
                    await pricingService.createPrices({
                        price_set_id: priceSetId,
                        data: [{
                            amount: targetPrice,
                            currency_code: "PKR"
                        }]
                    })
                } else {
                    logger.info(`  Price OK.`)
                }
            }
        }

        logger.info("Done.")
    } catch (e) {
        logger.error(`Critical Error: ${e.message}`)
        console.error(e)
    }
}
