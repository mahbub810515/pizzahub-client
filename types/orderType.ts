export type OrderStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "cancelled";

export type OrderType = {
  _id?: string;
  itemId: string;
  vendorId: string;
  customerId: string;
  deliveryDate: string | Date;
  deliveryAddress: string;
  message?: string;
  status: OrderStatus;
  createdAt: string | Date;
};