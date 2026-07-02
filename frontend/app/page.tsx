"use client";

import { FormEvent, useMemo, useState } from "react";
import { ArrowRight, GraduationCap, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type UserProfile = {
  gpa: string;
  annual_family_income: string;
  category: "General" | "OBC" | "SC" | "ST";
  gender: "Male" | "Female" | "Other";
  current_degree: "UG" | "PG" | "PhD";
};

type ScholarshipRecommendation = {
  id: string;
  name: string;
  provider: string;
  description: string;
  link: string;
  match_score: number;
  match_percentage: number;
  reasons: string[];
};

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://127.0.0.1:8000";

const GPA_MIN = 0;
const GPA_MAX = 10;

function validateGpa(raw: string): string | null {
  const trimmed = raw.trim();
  if (trimmed === "") {
    return "GPA is required.";
  }
  const n = Number(trimmed);
  if (!Number.isFinite(n)) {
    return "Enter a valid number.";
  }
  if (n < GPA_MIN || n > GPA_MAX) {
    return `GPA must be between ${GPA_MIN} and ${GPA_MAX}.`;
  }
  return null;
}

async function parseApiError(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      detail?: unknown;
    };
    if (Array.isArray(data.detail)) {
      const first = data.detail[0] as { msg?: string; loc?: unknown } | undefined;
      if (first?.msg) {
        return first.msg;
      }
    }
    if (typeof data.detail === "string") {
      return data.detail;
    }
  } catch {
    /* ignore */
  }
  return "Could not load recommendations. Check that the API is running.";
}

export default function HomePage() {
  const [form, setForm] = useState<UserProfile>({
    gpa: "8.0",
    annual_family_income: "400000",
    category: "OBC",
    gender: "Female",
    current_degree: "UG"
  });
  const [gpaError, setGpaError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<ScholarshipRecommendation[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dashboardTitle = useMemo(() => {
    if (recommendations.length === 0) {
      return "Matches";
    }
    return `Top ${recommendations.length}`;
  }, [recommendations.length]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const gpaErr = validateGpa(form.gpa);
    setGpaError(gpaErr);
    if (gpaErr) {
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(`${BACKEND_URL}/recommendations`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          gpa: Number(form.gpa),
          annual_family_income: Number(form.annual_family_income),
          category: form.category,
          gender: form.gender,
          current_degree: form.current_degree
        })
      });

      if (!response.ok) {
        throw new Error(await parseApiError(response));
      }

      const data: ScholarshipRecommendation[] = await response.json();
      setRecommendations(data);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Something went wrong.");
      setRecommendations([]);
    } finally {
      setIsLoading(false);
    }
  }

  const cardShell = "border-white/10 bg-card/40 shadow-none backdrop-blur-md";

  return (
    <main className="mx-auto flex min-h-screen max-w-5xl flex-col gap-10 px-4 py-12 md:py-16">
      <header className="space-y-2 text-center md:text-left">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">Scholarship recommender</p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground md:text-4xl">Government scholarships</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Minimal profile in, ranked matches out. Powered by FastAPI and a local eligibility dataset.
        </p>
      </header>

      <div className="grid gap-8 md:grid-cols-2 md:items-start">
        <Card className={cardShell}>
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-lg font-medium">Profile</CardTitle>
            <CardDescription className="text-xs">Required for scoring</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit} noValidate>
              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground" htmlFor="gpa">
                  GPA ({GPA_MIN}–{GPA_MAX})
                </Label>
                <Input
                  id="gpa"
                  aria-invalid={Boolean(gpaError)}
                  aria-describedby={gpaError ? "gpa-error" : undefined}
                  className={gpaError ? "border-red-400/70 focus-visible:ring-red-400/50" : ""}
                  inputMode="decimal"
                  max={GPA_MAX}
                  min={GPA_MIN}
                  step="0.01"
                  type="number"
                  value={form.gpa}
                  onBlur={() => setGpaError(validateGpa(form.gpa))}
                  onChange={(e) => {
                    setForm((prev) => ({ ...prev, gpa: e.target.value }));
                    if (gpaError) {
                      setGpaError(null);
                    }
                  }}
                />
                {gpaError ? (
                  <p id="gpa-error" className="text-xs text-red-400">
                    {gpaError}
                  </p>
                ) : (
                  <p className="text-xs text-muted-foreground">Indian-style scale; decimals allowed.</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground" htmlFor="annual_family_income">
                  Annual family income (INR)
                </Label>
                <Input
                  id="annual_family_income"
                  min={0}
                  required
                  type="number"
                  value={form.annual_family_income}
                  onChange={(e) => setForm((prev) => ({ ...prev, annual_family_income: e.target.value }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Category</Label>
                  <Select value={form.category} onValueChange={(value: UserProfile["category"]) => setForm((prev) => ({ ...prev, category: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="General">General</SelectItem>
                      <SelectItem value="OBC">OBC</SelectItem>
                      <SelectItem value="SC">SC</SelectItem>
                      <SelectItem value="ST">ST</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">Gender</Label>
                  <Select value={form.gender} onValueChange={(value: UserProfile["gender"]) => setForm((prev) => ({ ...prev, gender: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Gender" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Male">Male</SelectItem>
                      <SelectItem value="Female">Female</SelectItem>
                      <SelectItem value="Other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs text-muted-foreground">Current degree</Label>
                <Select value={form.current_degree} onValueChange={(value: UserProfile["current_degree"]) => setForm((prev) => ({ ...prev, current_degree: value }))}>
                  <SelectTrigger>
                    <SelectValue placeholder="Degree" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UG">UG</SelectItem>
                    <SelectItem value="PG">PG</SelectItem>
                    <SelectItem value="PhD">PhD</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <Button className="w-full gap-2 rounded-lg font-normal" disabled={isLoading} type="submit">
                {isLoading ? "Scoring…" : "Get recommendations"}
                {!isLoading ? <ArrowRight className="h-4 w-4 opacity-80" /> : null}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className={cardShell}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <div>
              <CardTitle className="flex items-center gap-2 text-lg font-medium">
                <Sparkles className="h-4 w-4 text-primary" />
                {dashboardTitle}
              </CardTitle>
              <CardDescription className="text-xs">Weighted fit vs. stored criteria</CardDescription>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {error ? (
              <p className="rounded-lg border border-red-400/30 bg-red-950/40 px-3 py-2 text-xs text-red-200">{error}</p>
            ) : null}

            {recommendations.length === 0 && !error ? (
              <p className="py-8 text-center text-sm text-muted-foreground">Submit your profile to see ranked scholarships.</p>
            ) : null}

            <ul className="space-y-3">
              {recommendations.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-white/5 bg-black/20 px-4 py-4 transition-colors hover:border-white/10"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-sm font-medium leading-snug">{item.name}</h3>
                      <p className="text-xs text-muted-foreground">{item.provider}</p>
                    </div>
                    <span className="shrink-0 tabular-nums text-xs font-medium text-primary">{item.match_percentage}%</span>
                  </div>

                  <Progress className="mb-3 h-1.5" value={item.match_percentage} />
                  <p className="mb-3 text-xs leading-relaxed text-muted-foreground">{item.description}</p>

                  <ul className="mb-3 space-y-0.5 text-[11px] text-muted-foreground/90">
                    {item.reasons.slice(0, 3).map((reason, index) => (
                      <li key={`${item.id}-reason-${index}`}>{reason}</li>
                    ))}
                  </ul>

                  <a
                    className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                    href={item.link}
                    rel="noreferrer"
                    target="_blank"
                  >
                    <GraduationCap className="h-3.5 w-3.5" />
                    Open portal
                  </a>
                </li>
              ))}
            </ul>

            {recommendations.length > 0 ? (
              <p className="border-t border-white/5 pt-4 text-[11px] leading-relaxed text-muted-foreground">
                Demo only — verify eligibility on official portals before applying.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
