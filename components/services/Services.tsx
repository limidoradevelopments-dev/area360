import ServiceSeal from "./ServiceSeal";
import ServicesSection, { type ServicesSectionProps } from "./ServicesSection";
import SealFilters from "./SealFilters";
import { SERVICES } from "./content";

/**
 * ─── Services ───
 *
 * The section as the page composes it: its seals carved on the server —
 * each sigil read from public/services at the build (ServiceSeal) — and
 * the stone and the cut they are made of, defined once (SealFilters),
 * handed to the client section that opens and shuts them.
 *
 * Server component.
 */
export type ServicesProps = Omit<ServicesSectionProps, "seals">;

export default function Services(props: ServicesProps) {
  const seals = SERVICES.map((service) => <ServiceSeal key={service.slug} id={service.slug} sigil={service.sigil} />);
  return (
    <>
      <SealFilters />
      <ServicesSection {...props} seals={seals} />
    </>
  );
}
