import repeat from "@lib/util/repeat"
import { HttpTypes } from "@medusajs/types"
import { Heading, Table } from "@medusajs/ui"

import Item from "@modules/cart/components/item"
import MobileCartItem from "@modules/cart/components/item/mobile-item"
import SkeletonLineItem from "@modules/skeletons/components/skeleton-line-item"

type ItemsTemplateProps = {
  cart?: HttpTypes.StoreCart
}

const ItemsTemplate = ({ cart }: ItemsTemplateProps) => {
  const items = cart?.items
  const sortedItems = items
    ? items.sort((a, b) => {
      return (a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1
    })
    : null

  return (
    <div>
      <div className="pb-3 flex items-center">
        <Heading className="text-[2rem] leading-[2.75rem] font-display uppercase tracking-wider text-brand-lime">Cart</Heading>
      </div>

      {/* Mobile View - Vertical Cards */}
      <div className="block md:hidden space-y-4">
        {sortedItems
          ? sortedItems.map((item) => (
            <MobileCartItem
              key={item.id}
              item={item}
              currencyCode={cart?.currency_code || "PKR"}
            />
          ))
          : repeat(3).map((i) => (
            <div key={i} className="h-32 bg-brand-surface animate-pulse rounded" />
          ))}
      </div>

      {/* Desktop View - Table */}
      <div className="hidden md:block">
        <Table className="bg-transparent">
          <Table.Header className="border-t-0 border-b border-brand-dark">
            <Table.Row className="!bg-transparent hover:!bg-transparent text-brand-grey txt-medium-plus font-display uppercase tracking-wider">
              <Table.HeaderCell className="!pl-0">Item</Table.HeaderCell>
              <Table.HeaderCell></Table.HeaderCell>
              <Table.HeaderCell>Quantity</Table.HeaderCell>
              <Table.HeaderCell>Price</Table.HeaderCell>
              <Table.HeaderCell className="!pr-0 text-right">Total</Table.HeaderCell>
            </Table.Row>
          </Table.Header>
          <Table.Body className="text-white">
            {sortedItems
              ? sortedItems.map((item) => (
                <Item
                  key={item.id}
                  item={item}
                  currencyCode={cart?.currency_code || "PKR"}
                />
              ))
              : repeat(5).map((i) => (
                <SkeletonLineItem key={i} />
              ))}
          </Table.Body>
        </Table>
      </div>
    </div>
  )
}

export default ItemsTemplate
