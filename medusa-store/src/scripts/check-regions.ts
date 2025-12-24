import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IRegionModuleService } from "@medusajs/types"

export default async function ({ container }: ExecArgs) {
    const logger = container.resolve("logger")
    const regionService: IRegionModuleService = container.resolve(Modules.REGION)

    const regions = await regionService.listRegions({}, { relations: ["countries"] })

    if (regions.length === 0) {
        logger.warn("NO REGIONS FOUND!")
    } else {
        logger.info(`Found ${regions.length} regions:`)
        regions.forEach(r => {
            logger.info(` - ${r.name} (${r.currency_code}) [${r.countries.map(c => c.iso_2).join(", ")}]`)
        })
    }
}
