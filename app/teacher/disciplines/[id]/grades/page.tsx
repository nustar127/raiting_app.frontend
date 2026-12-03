"use client";
import { useParams } from "next/navigation";
import { GradesEditor } from "@/components/grades/GradesEditor";

export default function Page() {
  const { id } = useParams<{ id: string }>();
  return <GradesEditor key={id} assignmentId={id} />;
}
