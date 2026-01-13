import { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"

export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
    const query = req.scope.resolve("query")
    const { cart_id } = req.params

    try {
        console.log(`[API] Looking for order with cart_id: ${cart_id}`)

        // Query the CART to get the linked order (Cart -> Order)
        const { data: carts } = await query.graph({
            entity: "cart",
            fields: ["order.id"],
            filters: {
                id: cart_id
            }
        })

        if (carts && carts.length > 0 && carts[0].order) { // Check if order exists on cart
            console.log(`[API] Found order via cart: ${carts[0].order.id}`)
            return res.json({ order_id: carts[0].order.id })
        }

        console.log(`[API] No order found for cart_id: ${cart_id}`)
        return res.status(404).json({ message: "Order not found for cart" })
    } catch (error) {
        console.error(`[API] Error finding order:`, error)
        return res.status(500).json({ message: (error as Error).message })
    }
}
