import { Suspense } from "react";
import { LoginForm } from "./LoginForm";

export const metadata = { title: "Вход — МРС БГУИР" };

export default function LoginPage() {
  return <Suspense><LoginForm /></Suspense>;
}
