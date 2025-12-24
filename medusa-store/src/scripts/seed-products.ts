import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
// @ts-ignore
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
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
    const remoteLink = container.resolve("remoteLink") // Try string key directly

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")

    if (!fs.existsSync(productsFilePath)) {
        logger.error(`Products file not found at: ${productsFilePath}`)
        return
    }

    logger.info(`Loading products from ${productsFilePath}...`)
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))
    logger.info(`Found ${data.products.length} products to seed.`)

    // 1. Create Categories
    const categoriesMap = new Map<string, string>()
    const uniqueCategories = [...new Set(data.products.map(p => p.category))]

    logger.info(`Creating/Verifying ${uniqueCategories.length} categories...`)

    for (const catName of uniqueCategories) {
        const handle = slugify(catName)
        try {
            const [existing] = await productService.listProductCategories({ handle }, { take: 1 })

            if (existing) {
                categoriesMap.set(catName, existing.id)
            } else {
                const created = await productService.createProductCategories({
                    name: catName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()),
                    handle: handle,
                    is_active: true,
                })
                categoriesMap.set(catName, created.id)
            }
        } catch (e) {
            logger.error(`Error processing category ${catName}: ${e.message}`)
        }
    }

    // 2. Create Products
    const usedHandles = new Set<string>()

    for (let i = 0; i < data.products.length; i++) {
        const p = data.products[i]
        let handle = slugify(p.name)

        // Ensure unique handle for this run
        if (usedHandles.has(handle)) {
            handle = `${handle}-${i}`
        }
        usedHandles.add(handle)

        // Ensure unique SKU
        // Use part of handle + index to be safe/unique
        const sku = p.sku || `SKU-${handle.substring(0, 10)}-${i}`

        try {
            const [existing] = await productService.listProducts({ handle }, { take: 1 })
            // Also check SKU if possible, but handle is main constraint for creation via this script
            if (existing) {
                logger.info(`Skipping existing product: ${p.name} (${handle})`)
                continue
            }

            logger.info(`Creating product: ${p.name} (Handle: ${handle})`)

            const categoryId = categoriesMap.get(p.category)

            const product = await productService.createProducts({
                title: p.name,
                handle: handle,
                description: p.description,
                category_ids: categoryId ? [categoryId] : [],
                images: p.images.map(url => ({ url })),
                options: [
                    { title: "Default Option", values: ["Default"] }
                ],
                variants: [
                    {
                        title: "Default Variant",
                        sku: sku,
                        options: { "Default Option": "Default" },
                        manage_inventory: false,
                    }
                ],
                status: "published",
            })

            // 3. Create Prices
            const variantId = product.variants[0].id

            const priceSet = await pricingService.createPriceSets({
                prices: [
                    {
                        amount: (p.price.current_price || 0) * 100,
                        currency_code: "PKR",
                    }
                ]
            })

            // Link Variant -> PriceSet
            await remoteLink.create({
                [Modules.PRODUCT]: { variant_id: variantId },
                [Modules.PRICING]: { price_set_id: priceSet.id }
            })
        } catch (e) {
            logger.error(`Error creating product ${p.name}: ${e.message}`)
        }
    }
    logger.info("Seeding complete!")
}
