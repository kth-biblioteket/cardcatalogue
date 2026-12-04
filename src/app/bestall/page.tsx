import type { Metadata } from "next";
import { OrderForm } from "./order-form";

export const metadata: Metadata = { title: "Beställning" };

export default function OrderPage() {
  return (
    <div>
      <h1 className="text-2xl sm:text-3xl">Beställning</h1>
      <p className="mt-3 mb-6 max-w-3xl text-lg leading-snug">
        Samla de kort och sidor du vill ha och skicka beställningen till biblioteket. Du får svar på den e-postadress du
        anger.
      </p>
      <OrderForm />
    </div>
  );
}
