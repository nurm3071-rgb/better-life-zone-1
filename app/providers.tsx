import StoreProviders from "@/components/StoreProviders";

export default function AppProviders({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return <StoreProviders>{children}</StoreProviders>;
}
