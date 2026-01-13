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

    // Target ALL suspected categories
    const targets = data.products.filter(p => ["amino_acids", "performance", "weight_gainers", "protein_powder", "weight_loss", "vitamins_minerals"].includes(p.category))

    logger.info(`Replacing Variants for ${targets.length} products...`)

    let fixed = 0

    for (const p of targets) {
        let handle = slugify(p.name)

        try {
            const [product] = await productService.listProducts({ handle }, { take: 1, select: ["id"], relations: ["variants"] })

            if (!product) continue

            // Determine price
            const priceAmount = (p.price.current_price || 0) * 100 || 500000

            // 1. DELETE EXISTING VARIANTS if exist
            if (product.variants && product.variants.length > 0) {
                const vIds = product.variants.map(v => v.id)
                await productService.deleteProductVariants(vIds)
            }

            // 2. CREATE NEW VARIANT
            // Correct signature: array of DTOs
            const [newVariant] = await productService.createProductVariants([
                {
                    product_id: product.id,
                    title: "Default Variant",
                    sku: `SKU-${handle}-V2`, // Unique suffix V2
                    manage_inventory: false,
                    options: { "Default Option": "Default" }
                }
            ])

            // 3. CREATE PRICE SET
            const priceSet = await pricingService.createPriceSets({
                prices: [{ amount: priceAmount, currency_code: "PKR" }]
            })

            // 4. LINK
            await remoteLink.create({
                [Modules.PRODUCT]: { variant_id: newVariant.id },
                [Modules.PRICING]: { price_set_id: priceSet.id }
            })

            fixed++
            if (fixed % 20 === 0) logger.info(`Fixed ${fixed}...`)

        } catch (e) {
            logger.error(`Error ${handle}: ${e.message}`)
        }
    }
    logger.info(`Operation Complete. Fixed ${fixed} products.`)
}
