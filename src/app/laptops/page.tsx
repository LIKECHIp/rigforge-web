import { DomainCatalogClient } from "@/components/catalog/DomainCatalogClient";

export const metadata = {
  title: "Laptops — RIGFORGE",
  description: "Strictly isolated Laptop aggregator comparing Gaming, Ultrabook, Creator, and Student models across New and Refurbished stores.",
};

export default function LaptopsPage() {
  return (
    <DomainCatalogClient
      domain="LAPTOP"
      title="Laptops Command Catalog"
      subtitle="Compare RTX gaming rigs, OLED ultrabooks, creator workstations, and student deals across authorized stores and certified refurbishers."
    />
  );
}
