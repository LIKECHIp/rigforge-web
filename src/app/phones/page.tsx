import { DomainCatalogClient } from "@/components/catalog/DomainCatalogClient";

export const metadata = {
  title: "Mobile Phones — RIGFORGE",
  description: "Strictly isolated Mobile Phone aggregator comparing Flagship, Camera, Gaming, and Budget phones across New and Pre-Owned stores.",
};

export default function PhonesPage() {
  return (
    <DomainCatalogClient
      domain="PHONE"
      title="Mobile Phones Command Catalog"
      subtitle="Flagship titanium phones, telephoto camera champs, esports beasts, and verified pre-owned deals with IMEI & warranty transparency."
    />
  );
}
