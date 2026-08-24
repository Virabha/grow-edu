import { getWorkshopCta } from "@/lib/public-content";
import { WorkshopCtaCards } from "./workshop-cta-cards";

export async function WorkshopCta() {
  const block = await getWorkshopCta();

  if (!block) return null;

  return <WorkshopCtaCards block={block} />;
}
