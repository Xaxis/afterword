import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { ChangePersonForm } from "@/components/ChangePersonForm";
import { Page } from "@/components/Page";
import { listMembers } from "@/server/plan/circle";
import { pagePlan } from "@/server/plan/page";
import { roleMeans } from "@/server/plan/words";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Change" };

export default async function ChangePerson({
  params,
}: {
  params: Promise<{ id: string; member: string }>;
}) {
  const { id, member } = await params;
  const here = `/plan/${id}/circle/${member}`;
  const { p, viewer } = await pagePlan(id, here);
  if (!p.isPlanner || p.state === "death") redirect(`/plan/${id}/circle`);
  if (!viewer.fresh) redirect(`/signin?again=1&next=${encodeURIComponent(here)}`);
  const m = (await listMembers(p)).find((x) => x.id === member && !x.isYou);
  if (!m) notFound();
  return (
    <Page>
      <BackLink href={`/plan/${id}/circle`}>Your circle</BackLink>
      <h1 className="text-h1 mb-10">{m.name}</h1>
      <ChangePersonForm
        planId={id}
        member={{
          id: m.id,
          role: m.role === "helper" ? "helper" : "trusted",
          executor: m.executor,
          relationship: m.relationship ?? "",
        }}
        means={{ helper: roleMeans("helper"), trusted: roleMeans("trusted") }}
      />
    </Page>
  );
}
