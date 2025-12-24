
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

function escapeCsv(text: string | number | boolean | null | undefined): string {
    if (text === null || text === undefined) return ""
    const stringText = String(text)
    if (stringText.includes(",") || stringText.includes("\"") || stringText.includes("\n")) {
        return `"${stringText.replace(/"/g, '""')}"`
    }
    return stringText
}

async function main() {
    const productsFilePath = path.resolve(process.cwd(), "../protonic_scraper/data/products.json")
    const csvOutputPath = path.resolve(process.cwd(), "data/mapped-products.csv")

    // Ensure output dir exists
    if (!fs.existsSync(path.dirname(csvOutputPath))) {
        fs.mkdirSync(path.dirname(csvOutputPath), { recursive: true })
    }

    if (!fs.existsSync(productsFilePath)) {
        console.error(`Products file not found at: ${productsFilePath}`)
        return
    }

    console.log(`Loading products from ${productsFilePath}...`)
    const data: ScrapedData = JSON.parse(fs.readFileSync(productsFilePath, "utf-8"))

    // Headers based on provided template + PKR
    const headers = [
        "Product Id", "Product Handle", "Product Title", "Product Subtitle", "Product Description",
        "Product Status", "Product Thumbnail", "Product Weight", "Product Length", "Product Width",
        "Product Height", "Product HS Code", "Product Origin Country", "Product MID Code", "Product Material",
        "Shipping Profile Id", "Product Sales Channel 1", "Product Collection Id", "Product Type Id",
        "Product Tag 1", "Product Discountable", "Product External Id",
        "Variant Id", "Variant Title", "Variant SKU", "Variant Barcode",
        "Variant Allow Backorder", "Variant Manage Inventory",
        "Variant Weight", "Variant Length", "Variant Width", "Variant Height",
        "Variant HS Code", "Variant Origin Country", "Variant MID Code", "Variant Material",
        "Variant Price PKR", // Changed EUR/USD to PKR
        "Variant Option 1 Name", "Variant Option 1 Value",
        "Product Image 1 Url", "Product Image 2 Url", "Product Image 3 Url", "Product Image 4 Url", "Product Image 5 Url"
    ]

    const rows: string[] = []
    rows.push(headers.join(","))

    const usedHandles = new Set<string>()

    for (let i = 0; i < data.products.length; i++) {
        const p = data.products[i]

        // Handle Logic
        let handle = slugify(p.name)
        if (usedHandles.has(handle)) {
            handle = `${handle}-${i}`
        }
        usedHandles.add(handle)

        const sku = p.sku || `SKU-${handle.substring(0, 10)}-${i}`
        const price = p.price.current_price || 0

        // Category Logic
        // Screenshot shows snake_case handles like /protein_powder
        // We will map this to Product Collection and Product Type as standard CSV columns
        const categoryHandle = p.category
            ? p.category.toLowerCase().trim().replace(/\s+/g, '_')
            : ""

        // CSV Row Construction
        const rowData = {
            "Product Handle": handle,
            "Product Title": p.name,
            "Product Description": p.description,
            "Product Status": "published",
            "Product Thumbnail": p.images[0] || "",
            "Product Sales Channel 1": "", // Default
            "Product Discountable": "TRUE",
            "Product Type": p.category || "",
            "Product Collection": categoryHandle,

            "Variant Title": "Default Variant",
            "Variant SKU": sku,
            "Variant Manage Inventory": "FALSE",
            "Variant Allow Backorder": "FALSE",
            "Variant Price PKR": price,

            "Variant Option 1 Name": "Default Option",
            "Variant Option 1 Value": "Default",
        }

        const cols = [
            "", // Product Id
            rowData["Product Handle"],
            rowData["Product Title"],
            "", // Subtitle
            rowData["Product Description"],
            rowData["Product Status"],
            rowData["Product Thumbnail"],
            "400", // Weight
            "", "", "", // Dimensions
            "", "", "", "", // Codes
            "", // Shipping Profile Id
            "", // Sales Channel
            rowData["Product Collection"], // Collection
            rowData["Product Type"], // Type
            "", // Tag
            rowData["Product Discountable"],
            "", // External Id
            "", // Variant Id
            rowData["Variant Title"],
            rowData["Variant SKU"],
            "", // Barcode
            rowData["Variant Allow Backorder"],
            rowData["Variant Manage Inventory"],
            "", "", "", "", // Variant Dims
            "", "", "", "", // Variant Codes
            rowData["Variant Price PKR"], // PKR
            rowData["Variant Option 1 Name"],
            rowData["Variant Option 1 Value"]
        ]

        // Images 1-5
        for (let imgIdx = 0; imgIdx < 5; imgIdx++) {
            cols.push(p.images[imgIdx] || "")
        }

        rows.push(cols.map(escapeCsv).join(","))
    } // End for loop

    // If multiple variants were here, we would add more rows with empty Product fields. 
    // But we have 1:1 mapping currently.

    fs.writeFileSync(csvOutputPath, rows.join("\n"))
    console.log(`Generated CSV at ${csvOutputPath} with ${data.products.length} products.`)
}

main().catch(console.error)
