import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IRegionModuleService, ISalesChannelModuleService, IRemoteLink } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const regionService: IRegionModuleService = container.resolve(Modules.REGION)
    const salesChannelService: ISalesChannelModuleService = container.resolve(Modules.SALES_CHANNEL)

    // List all regions to find 'pk'
    const regions = await regionService.listRegions({ countries: { iso_2: "pk" } }, { relations: ["countries"] })

    if (regions.length === 0) {
        logger.error("Region for 'pk' not found!")
        // Let's list all regions to see what we have
        const allRegions = await regionService.listRegions({}, { select: ["id", "name"], relations: ["countries"] })
        logger.info("Available Regions:", JSON.stringify(allRegions, null, 2))
        return
    }

    const pkRegion = regions[0]
    logger.info(`Found Region for PK: ${pkRegion.id} (${pkRegion.name})`)

    // In Medusa, Regions are not directly 1:1 with Sales Channels in the core entity always,
    // but the payment provider / fulfillment provider context is.
    // However, the Storefront often maps a Region to a default Sales Channel via configuration or API Key.
    // But checking if there is an explicit link would be good.
    // Actually, API Keys are linked to Sales Channels.
    // The Storefront Context dictates the sales channel. 
    // If the request uses a Publishable Key, that Key determines the SC.
    // If no Key, it falls back to default SC.

    // Let's checking if the Region has a metadata or specific relation?
    // In many setups, it's just implicit.

    // But let's check if the default SC contains this region?
    // Sales Channels don't "contain" regions directly in the data model usually (unless extended).

    // Wait, the Storefront URL `/pk/...` implies the storefront has determined the region is PK.
    // The storefront fetches products. The Storefront passes `x-publishable-api-key`.
    // We need to know if the Publishable Key used by the frontend matches the Default Sales Channel.

    // We can list Publishable Keys and their Sales Channels.
    const apiKeyModule = container.resolve(Modules.API_KEY)

    const keys = await apiKeyModule.listApiKeys({ type: "publishable" }, { take: 10 })

    const remoteLink = container.resolve("remoteLink")

    for (const key of keys) {
        logger.info(`Checking API Key: ${key.title} (${key.token})`)
        const links = await remoteLink.list({
            [Modules.API_KEY]: { api_key_id: key.id },
            [Modules.SALES_CHANNEL]: { sales_channel_id: [] } // get all sc
        })

        logger.info(`  Linked to SCs: ${JSON.stringify(links)}`)
    }
}
