import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/BackLink";
import { InviteForm } from "@/components/InviteForm";
import { Page } from "@/components/Page";
import { firstName } from "@/server/plan/access";
import { pagePlan } from "@/server/plan/page";
import { roleMeans } from "@/server/plan/words";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Invite someone" };

export default async function Invite({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const here = `/plan/${id}/circle/invite`;
  const { p, viewer } = await pagePlan(id, here);
  if (p.role === "trusted" || p.state === "death") redirect(`/plan/${id}/circle`);
  if (!viewer.fresh) redirect(`/signin?again=1&next=${encodeURIComponent(here)}`);
  return (
    <Page>
      <BackLink href={`/plan/${id}/circle`}>{p.isPlanner ? "Your circle" : "The circle"}</BackLink>
      <h1 className="text-h1 mb-4">Who would you like to invite?</h1>
      <p className="text-lead mb-8 font-serif">
        {p.isPlanner
          ? "They'll get an email with a link. It only works for them, at that address."
          : p.settingUp
            ? `A helper is emailed now, and can add to the plan with you. A trusted contact waits until ${firstName(p.name)} takes the plan over and says yes.`
            : `${firstName(p.name)} will be asked first. Nobody is invited until ${firstName(p.name)} says yes.`}
      </p>
      <div className="card card-pad">
        <InviteForm
          planId={id}
          isPlanner={p.isPlanner}
          settingUp={p.settingUp}
          means={{
            helper: roleMeans("helper", p.isPlanner ? undefined : firstName(p.name)),
            trusted: roleMeans("trusted", p.isPlanner ? undefined : firstName(p.name)),
          }}
        />
      </div>
    </Page>
  );
}
