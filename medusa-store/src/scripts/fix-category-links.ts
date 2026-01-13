import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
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

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")

    if (!fs.existsSync(productsFilePath)) {
        logger.error(`Products file not found at: ${productsFilePath}`)
        return
    }

    logger.info(`Loading products from ${productsFilePath}...`)
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // 1. Load Categories
    // We expect categories to exist.
    const categoriesMap = new Map<string, string>() // Category "raw" name from JSON -> Category ID
    const uniqueCategories = [...new Set(data.products.map(p => p.category))]

    logger.info(`Mapping ${uniqueCategories.length} categories...`)

    for (const catName of uniqueCategories) {
        const handle = slugify(catName)
        const [existing] = await productService.listProductCategories({ handle }, { take: 1 })

        if (existing) {
            categoriesMap.set(catName, existing.id)
            logger.info(`  Mapped '${catName}' -> ${existing.id} (${existing.name})`)
        } else {
            logger.warn(`  Category '${catName}' (handle: ${handle}) NOT found in DB.`)
        }
    }

    let updatedCount = 0
    let skippedCount = 0
    let notFoundCount = 0

    const usedHandles = new Set<string>()

    for (let i = 0; i < data.products.length; i++) {
        const p = data.products[i]
        let handle = slugify(p.name)

        if (usedHandles.has(handle)) {
            handle = `${handle}-${i}`
        }
        usedHandles.add(handle)

        const categoryId = categoriesMap.get(p.category)

        if (!categoryId) {
            // Should verify if we want to create it? For now, skip if no category found (unexpected).
            continue
        }

        const [product] = await productService.listProducts({ handle }, { take: 1, relations: ["categories"] })

        if (!product) {
            logger.warn(`Product not found: ${handle}`)
            notFoundCount++
            continue
        }

        const hasCategory = product.categories?.some(c => c.id === categoryId)

        if (hasCategory) {
            skippedCount++
        } else {
            logger.info(`Updating product ${handle} -> Adding category ${p.category}`)
            await productService.updateProducts(product.id, {
                category_ids: [categoryId] // We overwrite with the correct single category from JSON
            })
            updatedCount++
        }
    }

    logger.info(`Finished. Updated: ${updatedCount}, Skipped: ${skippedCount}, Not Found: ${notFoundCount}`)
}
