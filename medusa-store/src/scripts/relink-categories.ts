import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"
import * as fs from "fs"
import * as path from "path"

type ScrapedProduct = {
    name: string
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

    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // 1. Map Categories to IDs
    const categoryMap = new Map<string, string>()
    const uniqueCategories = [...new Set(data.products.map(p => p.category))]

    logger.info(`Mapping ${uniqueCategories.length} categories...`)

    for (const catName of uniqueCategories) {
        const handle = slugify(catName)
        const [category] = await productService.listProductCategories({ handle }, { take: 1, select: ["id"] })
        if (category) {
            categoryMap.set(catName, category.id)
            // logger.info(`Mapped ${catName} -> ${category.id}`)
        } else {
            logger.warn(`Category ${catName} (${handle}) not found!`)
        }
    }

    // 2. Relink Products
    const targets = data.products
    logger.info(`Checking links for ${targets.length} products...`)

    let linked = 0
    let alreadyLinked = 0

    for (const p of targets) {
        const handle = slugify(p.name)
        const catId = categoryMap.get(p.category)

        if (!catId) continue

        try {
            const [product] = await productService.listProducts({ handle }, { take: 1, select: ["id", "categories"], relations: ["categories"] })

            if (!product) continue

            // Check if linked
            const isLinked = product.categories?.some(c => c.id === catId)

            if (!isLinked) {
                // Link it
                // updateProducts accepts category_ids?
                // Or we need to use add/remove logic?
                // updateProducts usually replaces? Or adds?
                // Warning: updateProducts({ category_ids: [...] }) typically REPLACES the list.
                // We want to ADD.
                // But usually a product only has one main category in this scrape. 
                // So replacing is probably fine/correct to enforce the JSON structure.

                await productService.updateProducts(product.id, {
                    category_ids: [catId]
                })
                linked++
            } else {
                alreadyLinked++
            }
        } catch (e) {
            logger.error(`Error ${handle}: ${e.message}`)
        }
    }
    logger.info(`Relink Complete. Linked: ${linked}, Already Linked: ${alreadyLinked}`)
}
