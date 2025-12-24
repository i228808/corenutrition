
import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const remoteQuery = container.resolve("remoteQuery")

    const query = {
        product: {
            fields: ["id", "title", "handle"],
            sales_channels: {
                fields: ["id", "name"]
            }
        }
    }

    const { rows: products } = await remoteQuery(query)

    if (products.length === 0) {
        logger.warn("No products found.")
        return
    }

    logger.info("Checking Sales Channels for first 5 products:")
    products.slice(0, 5).forEach((p: any) => {
        const channels = p.sales_channels ? p.sales_channels.map((sc: any) => sc.name).join(", ") : "NONE"
        logger.info(` - ${p.title}: [${channels}]`)
    })
}
