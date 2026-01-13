import { Heading, Text } from "@medusajs/ui"
import { CheckCircleSolid } from "@medusajs/icons"

export default function OrderPlacedPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-brand-black px-4">
            <div className="text-center max-w-md">
                <CheckCircleSolid className="w-16 h-16 text-brand-lime mx-auto mb-6" />
                <Heading className="text-3xl font-display uppercase text-white mb-4">
                    Order Placed Successfully!
                </Heading>
                <Text className="text-brand-grey mb-6">
                    Thank you for your order. You will receive a confirmation email shortly with your order details.
                </Text>
                <a
                    href="/pk"
                    className="inline-block bg-brand-lime text-brand-black px-8 py-3 font-bold uppercase hover:bg-brand-limeHover transition-colors"
                >
                    Continue Shopping
                </a>
            </div>
        </div>
    )
}
