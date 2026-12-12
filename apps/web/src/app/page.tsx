import InvestigationConsole from "@/components/investigation-console";

type HomePageProps = {
  searchParams: Promise<{ mint?: string | string[] }>;
};

export default async function HomePage({ searchParams }: HomePageProps) {
  const params = await searchParams;
  const requestedMint = Array.isArray(params.mint) ? params.mint[0] ?? "" : params.mint ?? "";
  const candidate = requestedMint.trim();
  const initialMint = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(candidate) ? candidate : "";
  return <InvestigationConsole initialMint={initialMint} />;
}
