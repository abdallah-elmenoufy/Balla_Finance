import { redirect } from "next/navigation";
import { getPinHash, isAuthed } from "@/lib/auth";
import { login } from "@/app/actions/auth";
import PinForm from "@/components/PinForm";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
  if (!getPinHash()) redirect("/setup");
  if (await isAuthed()) redirect("/");
  return (
    <PinForm action={login} title="بلّا" subtitle="كل يوم خطوة أقرب للسداد الكامل" />
  );
}
