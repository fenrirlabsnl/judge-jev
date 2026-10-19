import { notFound } from "next/navigation";
import { EvaluationView } from "@/components/evaluation/EvaluationView";
import { getEval } from "@/lib/store";

export default async function EvalPage({ params }: { params: Promise<{ id: string }> }) {
  const ev = await getEval((await params).id);
  if (!ev) notFound();
  return <EvaluationView ev={ev} />;
}
