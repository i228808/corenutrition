"use client"

import { Text } from "@medusajs/ui"
import { updateLineItem } from "@lib/data/cart"
import { HttpTypes } from "@medusajs/types"
import CartItemSelect from "@modules/cart/components/cart-item-select"
import ErrorMessage from "@modules/checkout/components/error-message"
import DeleteButton from "@modules/common/components/delete-button"
import LineItemOptions from "@modules/common/components/line-item-options"
import LineItemPrice from "@modules/common/components/line-item-price"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import Spinner from "@modules/common/icons/spinner"
import Thumbnail from "@modules/products/components/thumbnail"
import { useState } from "react"

type MobileCartItemProps = {
    item: HttpTypes.StoreCartLineItem
    currencyCode: string
}

const MobileCartItem = ({ item, currencyCode }: MobileCartItemProps) => {
    const [updating, setUpdating] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const changeQuantity = async (quantity: number) => {
        setError(null)
        setUpdating(true)

        await updateLineItem({
            lineId: item.id,
            quantity,
        })
            .catch((err) => {
                setError(err.message)
            })
            .finally(() => {
                setUpdating(false)
            })
    }

    const maxQuantity = item.variant?.manage_inventory ? 10 : 10

    return (
        <div className="bg-brand-surface border border-brand-dark p-4" data-testid="mobile-cart-item">
            {/* Top Row: Image + Title */}
            <div className="flex gap-4 mb-4">
                <LocalizedClientLink
                    href={`/products/${item.product_handle}`}
                    className="flex-shrink-0 w-20 h-20 border border-brand-dark hover:border-brand-lime transition-all"
                >
                    <Thumbnail
                        thumbnail={item.thumbnail}
                        images={item.variant?.product?.images}
                        size="square"
                    />
                </LocalizedClientLink>

                <div className="flex-1 min-w-0">
                    <Text className="text-white font-display uppercase tracking-wide text-sm leading-tight" data-testid="product-title">
                        {item.product_title}
                    </Text>
                    <LineItemOptions variant={item.variant} data-testid="product-variant" />
                </div>
            </div>

            {/* Bottom Row: Quantity + Price + Delete */}
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                    <DeleteButton id={item.id} data-testid="product-delete-button" />
                    <CartItemSelect
                        value={item.quantity}
                        onChange={(value) => changeQuantity(parseInt(value.target.value))}
                        className="w-16 h-10 p-2 bg-brand-black border border-brand-dark text-white focus:border-brand-lime text-center"
                        data-testid="product-select-button"
                    >
                        {Array.from({ length: Math.min(maxQuantity, 10) }, (_, i) => (
                            <option value={i + 1} key={i} className="bg-brand-black text-white">
                                {i + 1}
                            </option>
                        ))}
                    </CartItemSelect>
                    {updating && <Spinner className="text-brand-lime w-4 h-4" />}
                </div>

                <div className="text-right">
                    <LineItemPrice
                        item={item}
                        style="tight"
                        currencyCode={currencyCode}
                    />
                </div>
            </div>

            <ErrorMessage error={error} data-testid="product-error-message" />
        </div>
    )
}

export default MobileCartItem
