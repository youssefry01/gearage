import type { AddressView } from "./address";

/** Where an order goes, as the order stored it. Null for gift cards, which go nowhere (ADR 0059). */
export type OrderDelivery = Pick<
  AddressView,
  "governorate" | "city" | "area" | "street" | "building" | "floor" | "apartment" | "landmark"
> & {
  name: string;
  phone: string;
  etaMinDays: number;
  etaMaxDays: number;
};

type Stored = {
  digital: boolean;
  shipName: string | null;
  shipPhone: string | null;
  shipGovernorate: string | null;
  shipCity: string | null;
  shipArea: string | null;
  shipStreet: string | null;
  shipBuilding: string | null;
  shipFloor: string | null;
  shipApartment: string | null;
  shipLandmark: string | null;
  etaMinDays?: number | null;
  etaMaxDays?: number | null;
};

/** The database guarantees that an order with a parcel has every one of these fields. */
export function deliveryOf(o: Stored): OrderDelivery | null {
  if (o.digital) return null;
  return {
    name: o.shipName!,
    phone: o.shipPhone!,
    governorate: o.shipGovernorate!,
    city: o.shipCity!,
    area: o.shipArea!,
    street: o.shipStreet!,
    building: o.shipBuilding!,
    floor: o.shipFloor,
    apartment: o.shipApartment,
    landmark: o.shipLandmark,
    etaMinDays: o.etaMinDays ?? 0,
    etaMaxDays: o.etaMaxDays ?? 0,
  };
}
