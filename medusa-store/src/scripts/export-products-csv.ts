import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IProductModuleService } from "@medusajs/types"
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

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const productService: IProductModuleService = container.resolve(Modules.PRODUCT)

    // Load scraped products
    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // Build price map by exact product name
    const priceMap = new Map<string, number>()
    for (const p of data.products) {
        if (p.price.current_price) {
            priceMap.set(p.name, p.price.current_price)
        }
    }
    logger.info(`Loaded ${priceMap.size} products with prices from JSON`)

    // Get ALL products from DB
    let offset = 0
    const limit = 50
    const rows: string[] = []

    // CSV Header
    rows.push("Product Id,Product Handle,Product Title,Product Subtitle,Product Description,Product Status,Product Thumbnail,Product Weight,Product Length,Product Width,Product Height,Product HS Code,Product Origin Country,Product MID Code,Product Material,Shipping Profile Id,Product Sales Channel 1,Product Collection Id,Product Type Id,Product Tag 1,Product Discountable,Product External Id,Variant Id,Variant Title,Variant SKU,Variant Barcode,Variant Allow Backorder,Variant Manage Inventory,Variant Weight,Variant Length,Variant Width,Variant Height,Variant HS Code,Variant Origin Country,Variant MID Code,Variant Material,Variant Price PKR,Variant Option 1 Name,Variant Option 1 Value,Product Image 1 Url")

    let matched = 0
    let unmatched = 0

    while (true) {
        const products = await productService.listProducts({}, { skip: offset, take: limit, select: ["id", "handle", "title", "thumbnail", "status"], relations: ["variants"] })

        if (products.length === 0) break

        for (const p of products) {
            const variant = p.variants && p.variants[0]
            const vId = variant ? variant.id : ""
            const vTitle = variant ? (variant.title || "Default") : "Default"
            const vSku = variant ? (variant.sku || "") : ""

            // Match by exact name
            const price = priceMap.get(p.title)
            if (price) {
                matched++
            } else {
                unmatched++
            }

            // Use matched price or default 5000
            const priceValue = price ? price : 5000

            // Escape title for CSV
            const escapedTitle = `"${(p.title || "").replace(/"/g, '""')}"`

            // Build CSV row
            const row = [
                p.id,
                p.handle,
                escapedTitle,
                "",
                "",
                p.status,
                p.thumbnail || "",
                "400",
                "", "", "", "", "", "", "", "", "", "", "", "",
                "TRUE",
                "",
                vId,
                vTitle,
                vSku,
                "",
                "FALSE",
                "FALSE",
                "", "", "", "", "", "", "", "",
                priceValue.toString(),
                "Size",
                "Default",
                p.thumbnail || ""
            ].join(",")

            rows.push(row)
        }

        offset += limit
    }

    // Write CSV
    const csvPath = path.resolve(process.cwd(), "products-update.csv")
    fs.writeFileSync(csvPath, rows.join("\n"), "utf-8")
    logger.info(`Exported ${rows.length - 1} products to ${csvPath}`)
    logger.info(`Matched: ${matched}, Unmatched (using 5000 PKR): ${unmatched}`)
}
