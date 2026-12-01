"use client";
import { TenantApp } from "@/components/tenant/TenantApp";
import { Phone } from "@/components/ui";

// Tenant phone on its own, full screen.
export default function TenantPage() {
  return (
    <Phone bare>
      <TenantApp />
    </Phone>
  );
}
