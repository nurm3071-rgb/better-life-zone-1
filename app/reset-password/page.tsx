import AuthPage from "../../src/components/AuthPage.jsx";

type ResetPasswordPageProps = {
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const { token } = await searchParams;
  return <AuthPage mode="reset" resetToken={Array.isArray(token) ? "" : token || ""} />;
}
