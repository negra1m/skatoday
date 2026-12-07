import Image from "next/image";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentSession } from "@/lib/session";
import { listBodyLogs } from "@/db/queries";
import { logBody } from "@/db/mutations";
import { listBodyPhotos } from "@/db/plan";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { DeleteButton } from "@/components/ui/delete-button";
import { LogSwipeRow } from "@/components/ui/log-swipe-row";
import { TodayLogCard } from "@/components/body/TodayLogCard";
import { WeightChart } from "@/components/hud/WeightChart";
import { deleteBodyLogAction, deleteBodyPhotoAction, uploadBodyPhotoAction } from "../actions";
import { todayISO } from "@/lib/utils";
import { getT } from "@/lib/i18n/server";
import { tf } from "@/lib/i18n/dict";

async function save(formData: FormData) {
  "use server";
  const s = (await getCurrentSession())!;
  const num = (k: string) => {
    const v = formData.get(k);
    return v ? Number(v) : null;
  };
  logBody({
    profileId: s.profile.id,
    date: todayISO(s.user.timezone),
    weightKg: num("weightKg"),
    waistCm: num("waistCm"),
    bodyFatPct: num("bodyFatPct"),
    visceralFat: num("visceralFat"),
    muscleMassKg: num("muscleMassKg"),
    waterPct: num("waterPct"),
    energy: num("energy"),
    mood: num("mood"),
    sleepHours: num("sleepHours"),
    notes: (formData.get("notes") as string) || null,
  });
  revalidatePath("/corpo");
  redirect("/corpo");
}

export default async function CorpoPage() {
  const s = (await getCurrentSession())!;
  const t = await getT();
  const logs = listBodyLogs(s.profile.id);
  const last = logs[0];
  const todayLog = last && last.date === todayISO(s.user.timezone) ? last : undefined;
  const photos = listBodyPhotos(s.profile.id);

  return (
    <div className="space-y-4">
      <h1 className="text-hud text-2xl font-semibold">{t("body.title")}</h1>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{t("body.today_log")}</CardTitle>
        </CardHeader>
        <CardContent>
          <TodayLogCard
            key={todayLog ? JSON.stringify(todayLog) : "no-log"}
            action={save}
            today={todayLog ?? null}
            defaults={last ?? null}
            fields={[
              { key: "weightKg", label: t("body.weight"), step: "0.1" },
              { key: "waistCm", label: "Cintura (cm)", step: "0.5" },
              { key: "bodyFatPct", label: t("body.fat_pct"), step: "0.1" },
              { key: "visceralFat", label: t("body.visceral"), step: "0.1" },
              { key: "muscleMassKg", label: t("body.muscle"), step: "0.1" },
              { key: "waterPct", label: t("body.water_pct"), step: "0.1" },
              { key: "sleepHours", label: t("body.sleep_h"), step: "0.5" },
              { key: "energy", label: t("body.energy_10"), step: "1" },
              { key: "mood", label: t("body.mood_10"), step: "1" },
            ]}
            labels={{
              notes: t("common.notes"),
              save: t("common.save"),
              cancel: t("common.cancel"),
              edit: t("common.edit"),
            }}
          />
        </CardContent>
      </Card>

      {logs.filter((l) => l.weightKg != null).length >= 2 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("body.evolution")}</CardTitle>
          </CardHeader>
          <CardContent>
            <WeightChart
              points={logs
                .filter((l) => l.weightKg != null)
                .map((l) => ({ date: l.date, weight: l.weightKg as number }))
                .reverse()}
            />
          </CardContent>
        </Card>
      )}

      {/* Fotos de acompanhamento */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Fotos ({photos.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-[10px] text-muted-foreground">
            Frente, lado e costas, mensalmente, com iluminação parecida. É o melhor termômetro do progresso.
          </p>
          {photos.length > 0 && (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((ph) => (
                <div key={ph.id} className="group relative overflow-hidden rounded-md border border-border">
                  <Image
                    src={`/uploads/${ph.filename}`}
                    alt={ph.pose ?? "foto"}
                    width={300}
                    height={300}
                    className="aspect-square w-full object-cover"
                    unoptimized
                  />
                  <span className="absolute bottom-0 left-0 right-0 bg-background/80 px-1.5 py-0.5 text-[9px] uppercase tracking-widest text-muted-foreground">
                    {ph.date}
                    {ph.pose ? ` · ${ph.pose}` : ""}
                  </span>
                  <div className="absolute top-1 right-1 opacity-0 transition-opacity group-hover:opacity-100">
                    <DeleteButton action={deleteBodyPhotoAction} id={ph.id} message="Deletar essa foto?" />
                  </div>
                </div>
              ))}
            </div>
          )}
          <form
            action={uploadBodyPhotoAction}
            encType="multipart/form-data"
            className="space-y-2 rounded-md border border-border bg-muted/30 p-3"
          >
            <Input type="file" name="file" accept="image/*" required />
            <div className="grid grid-cols-2 gap-2">
              <Select name="pose" defaultValue="frente">
                <option value="frente">Frente</option>
                <option value="lado">Lado</option>
                <option value="costas">Costas</option>
                <option value="outro">Outro</option>
              </Select>
              <Input name="caption" placeholder="Legenda (opcional)" />
            </div>
            <Button type="submit" size="sm" className="w-full">
              Enviar foto
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{tf(t("body.history_n"), { n: logs.length })}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.map((l) => (
            <LogSwipeRow
              key={l.id}
              id={l.id}
              editHref={`/corpo/${l.id}`}
              deleteAction={deleteBodyLogAction}
              confirmMessage={t("body.confirm_delete")}
            >
              <div className="border border-border bg-card px-3 py-2">
                <div className="text-hud text-xs uppercase tracking-widest text-muted-foreground">{l.date}</div>
                <div className="text-sm">
                  {l.weightKg ? `${l.weightKg}kg` : "—"}
                  {l.bodyFatPct ? ` · ${l.bodyFatPct}% ${t("body.fat_short")}` : ""}
                  {l.energy ? ` · ${t("body.energy_short")} ${l.energy}` : ""}
                </div>
                {l.notes && <div className="mt-0.5 text-xs text-muted-foreground">{l.notes}</div>}
              </div>
            </LogSwipeRow>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
