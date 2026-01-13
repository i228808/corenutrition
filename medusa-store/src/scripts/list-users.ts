import { ExecArgs } from "@medusajs/framework/types"
import { Modules } from "@medusajs/framework/utils"
import { IUserModuleService } from "@medusajs/types"
import { Logger } from "@medusajs/medusa"

export default async function ({ container }: ExecArgs) {
    const logger: Logger = container.resolve("logger")
    const userService: IUserModuleService = container.resolve(Modules.USER)

    const email = "admin@medusa-test.com"
    const password = "password" // Medusa usually handles hashing internally or via auth provider

    // In Medusa 2.0, creating a user is often done via the User Module, 
    // but the Auth Module handles authentication identity.
    // However, for a simple admin user, we can try creating it.

    // Actually, the CLI `medusa user -e ... -p ...` is the best way. 
    // But since I need to do it and return it, I'll try to list existing users first.

    const users = await userService.listUsers({}, { take: 5 })

    if (users.length > 0) {
        logger.info("Found existing users:")
        for (const u of users) {
            logger.info(` - ID: ${u.id}, Email: ${u.email}, First Name: ${u.first_name}, Last Name: ${u.last_name}`)
        }
        logger.info("You can try resetting the password if you know the email.")
    } else {
        logger.info("No users found.")
    }
}
