"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/error";
import type { Dealer } from "@/lib/types";
import { dealerService } from "@/services/dealer.service";
import { Field, OrderButton, OrderDialog, OrderInput } from "./order-ui";

type Props = {
  token: string;
  outletId: string;
  onClose: () => void;
  onCreated: (dealer: Dealer) => void;
};

export function DealerDialog({ token, outletId, onClose, onCreated }: Props) {
  const qc = useQueryClient();
  const create = useMutation({
    mutationFn: (data: FormData) =>
      dealerService.createDealer(
        {
          outletId: outletId || null,
          name: data.get("name"),
          contactPerson: data.get("contactPerson") || undefined,
          phone: data.get("phone") || undefined,
          whatsapp: data.get("whatsapp") || undefined,
          email: data.get("email") || undefined,
          gstin: data.get("gstin")?.toString().toUpperCase() || undefined,
          address: data.get("address") || undefined,
        },
        token,
      ),
    onSuccess: ({ dealer }) => {
      qc.invalidateQueries({ queryKey: ["dealers-select"] });
      qc.invalidateQueries({ queryKey: ["dealers"] });
      toast.success("Dealer added");
      onCreated(dealer);
    },
    onError: (err) => toast.error(getErrorMessage(err, "Couldn’t add the dealer")),
  });

  return (
    <OrderDialog
      open
      title="New dealer"
      description="Only the company name is required."
      size="lg"
      onClose={onClose}
      footer={
        <div className="flex justify-end gap-2">
          <OrderButton variant="outline" onClick={onClose}>
            Cancel
          </OrderButton>
          <OrderButton type="submit" form="new-dealer" disabled={create.isPending}>
            {create.isPending ? "Saving…" : "Save and select"}
          </OrderButton>
        </div>
      }
    >
      <form
        id="new-dealer"
        className="grid gap-3 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          create.mutate(new FormData(event.currentTarget));
        }}
      >
        <Field label="Company name" className="sm:col-span-2">
          <OrderInput name="name" required minLength={2} autoComplete="organization" />
        </Field>
        <Field label="Contact person">
          <OrderInput name="contactPerson" />
        </Field>
        <Field label="Phone">
          <OrderInput name="phone" type="tel" />
        </Field>
        <Field label="WhatsApp number">
          <OrderInput name="whatsapp" type="tel" />
        </Field>
        <Field label="Email">
          <OrderInput name="email" type="email" />
        </Field>
        <Field label="GSTIN">
          <OrderInput name="gstin" className="uppercase" />
        </Field>
        <Field label="Address">
          <OrderInput name="address" />
        </Field>
      </form>
    </OrderDialog>
  );
}
