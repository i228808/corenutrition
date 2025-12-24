import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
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

type ScrapedData = {
    products: ScrapedProduct[]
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
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")

    if (!fs.existsSync(productsFilePath)) {
        logger.error(`Products file not found at: ${productsFilePath}`)
        return
    }

    logger.info(`Loading products from ${productsFilePath}...`)
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // We iterate through the JSON to ensure every single item there has a price in Medusa
    const usedHandles = new Set<string>()

    for (let i = 0; i < data.products.length; i++) {
        const p = data.products[i]
        let handle = slugify(p.name)

        // Match the seeding logic for unique handles
        if (usedHandles.has(handle)) {
            handle = `${handle}-${i}`
        }
        usedHandles.add(handle)

        const sku = p.sku || `SKU-${handle.substring(0, 10)}-${i}`
        const priceAmount = (p.price.current_price || 0) * 100

        try {
            // 1. Find Product
            const [product] = await productService.listProducts({ handle }, {
                take: 1,
                relations: ["variants", "options"]
            })

            if (!product) {
                logger.warn(`Product not found for handle: ${handle}. (Maybe seed didn't run fully?) Skipping.`)
                continue
            }

            logger.info(`Checking ${p.name} (${handle})...`)

            let variantId: string

            // 2. Ensure Variant Exists
            if (product.variants.length > 0) {
                variantId = product.variants[0].id
            } else {
                logger.info(`  No variants found. Creating Default Variant...`)
                let optionId: string | undefined
                const defaultOption = product.options.find(o => o.title === "Default Option")
                if (defaultOption) {
                    optionId = defaultOption.id
                } else {
                    const createdOptions = await productService.createProductOptions(product.id, [
                        { title: "Default Option", values: ["Default"] }
                    ])
                    optionId = createdOptions[0].id
                }

                const [variant] = await productService.createProductVariants(product.id, [
                    {
                        title: "Default Variant",
                        sku: sku,
                        options: { "Default Option": "Default" },
                        manage_inventory: false,
                    }
                ])
                variantId = variant.id
            }

            // 3. Check for existing PriceSet Link
            const links = await remoteLink.list({
                [Modules.PRODUCT]: { variant_id: variantId },
            })

            // Debug logging
            // logger.info(`Links for ${variantId}: ${JSON.stringify(links)}`)

            // The logic fails. Let's traverse defensively.
            let priceSetId: string | undefined

            for (const link of links) {
                if (link && typeof link === 'object') {
                    // The link key for pricing might vary or be dynamic.
                    // But strictly it should include the PRICING module key.
                    const pricingData = link[Modules.PRICING]
                    if (pricingData && typeof pricingData === 'object' && pricingData.price_set_id) {
                        priceSetId = pricingData.price_set_id
                        break
                    }
                }
            }

            if (priceSetId) {
                // Check if prices exist
                const priceSet = await pricingService.retrievePriceSet(priceSetId, { relations: ["prices"] })

                const hasPkrPrice = priceSet.prices?.some(price => price.currency_code === "PKR")

                if (hasPkrPrice) {
                    logger.info(`  OK: Price already exists (${priceAmount / 100} PKR).`)
                } else {
                    logger.info(`  PriceSet exists but missing PKR price. Adding...`)
                    await pricingService.createPrices({
                        price_set_id: priceSetId,
                        data: [{
                            amount: priceAmount,
                            currency_code: "PKR",
                        }]
                    })
                    logger.info(`  Added PKR price.`)
                }

            } else {
                logger.info(`  No PriceSet linked. Creating new PriceSet...`)

                const priceSet = await pricingService.createPriceSets({
                    prices: [
                        {
                            amount: priceAmount,
                            currency_code: "PKR",
                        }
                    ]
                })

                await remoteLink.create({
                    [Modules.PRODUCT]: { variant_id: variantId },
                    [Modules.PRICING]: { price_set_id: priceSet.id }
                })
                logger.info(`  Created and Linked PriceSet.`)
            }

        } catch (e) {
            logger.error(`Error processing ${handle}: ${e.message}`)
        }
    }
    logger.info("Fix Script Complete.")
}
