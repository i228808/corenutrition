import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService, IPricingModuleService, IRemoteLink } from "@medusajs/types"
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
    return text.toString().toLowerCase().trim().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-')
}

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)
    const pricingService: IPricingModuleService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    const aminoProducts = data.products.filter(p => p.category === "amino_acids")
    logger.info(`Found ${aminoProducts.length} Amino Acids products in JSON.`)

    for (const p of aminoProducts) {
        let handle = slugify(p.name)

        // Find product
        const [product] = await productService.listProducts({ handle }, { take: 1, relations: ["variants"] })

        if (!product) {
            logger.info(`Product ${handle} missing. Creating...`)
            // Start creation logic (simplified for repair)
            const [category] = await productService.listProductCategories({ handle: 'amino_acids' }, { take: 1 })
            if (!category) continue

            const newProduct = await productService.createProducts({
                title: p.name,
                handle: handle,
                category_ids: [category.id],
                variants: [{ title: "Default Variant", sku: p.sku || `SKU-${handle}`, manage_inventory: false }]
            })

            // Create price
            const priceSet = await pricingService.createPriceSets({
                prices: [{ amount: (p.price.current_price || 0) * 100, currency_code: "PKR" }]
            })

            await remoteLink.create({
                [Modules.PRODUCT]: { variant_id: newProduct.variants[0].id },
                [Modules.PRICING]: { price_set_id: priceSet.id }
            })
            logger.info(`Created ${handle}`)
            continue
        }

        // Check Variants
        if (!product.variants || product.variants.length === 0) {
            logger.info(`Product ${handle} exists but HAS NO VARIANTS. Fixing...`)
            const variant = await productService.createProductVariants(product.id, [{
                title: "Default Variant",
                sku: p.sku || `SKU-${handle}`,
                manage_inventory: false
            }])
            // Add price
            const priceSet = await pricingService.createPriceSets({
                prices: [{ amount: (p.price.current_price || 0) * 100, currency_code: "PKR" }]
            })
            await remoteLink.create({
                [Modules.PRODUCT]: { variant_id: variant[0].id },
                [Modules.PRICING]: { price_set_id: priceSet.id }
            })
            logger.info(`Fixed variants/prices for ${handle}`)
            continue
        }

        // Check Price
        const variantId = product.variants[0].id
        const links = await remoteLink.list({
            [Modules.PRODUCT]: { variant_id: variantId },
            [Modules.PRICING]: { price_set_id: [] }
        })

        if (links.length === 0) {
            logger.info(`Product ${handle} has variant but NO PRICE SET. Fixing...`)
            const priceSet = await pricingService.createPriceSets({
                prices: [{ amount: (p.price.current_price || 0) * 100, currency_code: "PKR" }]
            })
            await remoteLink.create({
                [Modules.PRODUCT]: { variant_id: variantId },
                [Modules.PRICING]: { price_set_id: priceSet.id }
            })
            logger.info(`Fixed prices for ${handle}`)
        } else {
            // Check if price set actually has prices?
            // Assuming if link exists, it's okay for now, or we could drill down.
        }
    }
}
