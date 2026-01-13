import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IRegionModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const regionService: IRegionModuleService = container.resolve(Modules.REGION)

    const regions = await regionService.listRegions({}, { relations: ["countries"] })

    logger.info(`Found ${regions.length} regions:`)
    for (const r of regions) {
        logger.info(` - Region: ${r.name} (${r.id})`)
        logger.info(`   Currency: ${r.currency_code}`)
        logger.info(`   Countries: ${r.countries.map(c => c.iso_2).join(", ")}`)
    }
}
