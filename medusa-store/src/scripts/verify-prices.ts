import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
// @ts-ignore
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const productService = container.resolve(Modules.PRODUCT)
    const pricingService = container.resolve(Modules.PRICING)
    const remoteLink = container.resolve("remoteLink")
    const remoteQuery = container.resolve("remoteQuery")

    logger.info("Final Verified...")

    const query = {
        product: {
            fields: ["title", "handle"],
            variants: {
                fields: ["sku"],
                price_set: {
                    fields: ["id"],
                    prices: {
                        fields: ["amount", "currency_code"]
                    }
                }
            }
        }
    }

    // Check random 10
    const { rows: products } = await remoteQuery(query)
    const sample = products.slice(0, 10)

    sample.forEach((p: any) => {
        logger.info(`Product: ${p.title}`)
        if (p.variants) {
            p.variants.forEach((v: any) => {
                logger.info(`  Variant: ${v.sku}`)
                if (v.price_set && v.price_set.prices) {
                    v.price_set.prices.forEach((pr: any) => {
                        logger.info(`    Price: ${pr.amount} ${pr.currency_code}`)
                    })
                } else {
                    logger.warn(`    NO PRICES DETECTED!`)
                }
            })
        }
    })
    try {
    } catch (error) {
        logger.error(`Verification failed: ${error.message}`)
        console.error(error)
    }
}
