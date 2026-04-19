"use client";

import type { CheckInReminder, ContactChannel, ContactLog, ContactMethod, ImportantDate, Person, RelationshipType } from "@anbu/core";
import type { User } from "firebase/auth";
import { onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import { Clock, RefreshCw, Send, UsersRound } from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getFirebaseAuth, getGoogleAuthProvider } from "@/lib/firebase-client";

type Session =
  | {
      provider: "firebase";
      user: User;
      username: string;
    }
  | {
      provider: "mock";
      username: string;
    };

const authMode = process.env.NEXT_PUBLIC_AUTH_MODE ?? (process.env.NODE_ENV === "production" ? "firebase" : "mock");

const relationshipTypeLabels: Record<RelationshipType, string> = {
  family: "가족",
  friend: "친구",
  colleague: "동료",
  acquaintance: "지인",
  other: "기타"
};

const channelLabels: Record<ContactChannel, string> = {
  in_person: "만남",
  phone: "전화",
  message: "메시지",
  email: "이메일",
  video: "영상통화",
  other: "기타"
};

export function RelationshipConsole() {
  const [session, setSession] = useState<Session | null>(null);
  const [mockUsername, setMockUsername] = useState("");
  const [people, setPeople] = useState<Person[]>([]);
  const [contactLogs, setContactLogs] = useState<ContactLog[]>([]);
  const [checkIns, setCheckIns] = useState<CheckInReminder[]>([]);
  const [personName, setPersonName] = useState("");
  const [relationshipType, setRelationshipType] = useState<RelationshipType>("friend");
  const [contactMethods, setContactMethods] = useState("");
  const [tags, setTags] = useState("");
  const [interests, setInterests] = useState("");
  const [importantDates, setImportantDates] = useState("");
  const [context, setContext] = useState("");
  const [notes, setNotes] = useState("");
  const [checkInCadenceDays, setCheckInCadenceDays] = useState(30);
  const [selectedPersonId, setSelectedPersonId] = useState("");
  const [contactedAt, setContactedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [channel, setChannel] = useState<ContactChannel>("message");
  const [summary, setSummary] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [isSubmittingPerson, setIsSubmittingPerson] = useState(false);
  const [isSubmittingContact, setIsSubmittingContact] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const username = useMemo(() => session?.username ?? "", [session]);
  const peopleById = useMemo(() => new Map(people.map((person) => [person.id, person])), [people]);

  useEffect(() => {
    if (authMode === "mock") {
      const savedUsername = window.localStorage.getItem("anbu.username");

      if (savedUsername) {
        const nextSession: Session = { provider: "mock", username: savedUsername };
        setMockUsername(savedUsername);
        setSession(nextSession);
        void loadDashboard(nextSession);
      }

      return;
    }

    return onAuthStateChanged(getFirebaseAuth(), (nextUser) => {
      if (nextUser) {
        const nextSession: Session = {
          provider: "firebase",
          user: nextUser,
          username: nextUser.displayName?.split(" ")[0] ?? nextUser.email ?? "사용자"
        };
        setSession(nextSession);
        void loadDashboard(nextSession);
      } else {
        setSession(null);
        setPeople([]);
        setContactLogs([]);
        setCheckIns([]);
      }
    });
  }, []);

  useEffect(() => {
    if (!selectedPersonId && people[0]) {
      setSelectedPersonId(people[0].id);
    }
  }, [people, selectedPersonId]);

  async function loadDashboard(activeSession = session) {
    if (!activeSession) {
      return;
    }

    setError(null);

    const headers = await createAuthHeaders(activeSession);
    const [peopleResponse, logsResponse, checkInsResponse] = await Promise.all([
      fetch("/api/people?limit=100", { headers }),
      fetch("/api/contact-logs?limit=30", { headers }),
      fetch("/api/check-ins?limit=30&includeUpcoming=true", { headers })
    ]);

    if (!peopleResponse.ok || !logsResponse.ok || !checkInsResponse.ok) {
      setError("데이터를 불러오지 못했습니다.");
      return;
    }

    const peopleData = (await peopleResponse.json()) as { people: Person[] };
    const logsData = (await logsResponse.json()) as { contactLogs: ContactLog[] };
    const checkInsData = (await checkInsResponse.json()) as { checkIns: CheckInReminder[] };

    setPeople(peopleData.people);
    setContactLogs(logsData.contactLogs);
    setCheckIns(checkInsData.checkIns);
  }

  async function handleMockLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const username = mockUsername.trim();

    if (!username) {
      setError("로컬 개발용 username을 입력해주세요.");
      return;
    }

    const nextSession: Session = { provider: "mock", username };
    window.localStorage.setItem("anbu.username", username);
    setSession(nextSession);
    await loadDashboard(nextSession);
  }

  async function handleLogout() {
    if (session?.provider === "firebase") {
      await signOut(getFirebaseAuth());
      return;
    }

    window.localStorage.removeItem("anbu.username");
    setSession(null);
    setPeople([]);
    setContactLogs([]);
    setCheckIns([]);
  }

  async function handleCreatePerson(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!session) {
      return;
    }

    if (!personName.trim()) {
      setError("이름을 입력해주세요.");
      return;
    }

    setIsSubmittingPerson(true);
    setError(null);

    try {
      const response = await fetch("/api/people", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(await createAuthHeaders(session))
        },
        body: JSON.stringify({
          name: personName,
          relationshipType,
          contactMethods: parseContactMethods(contactMethods),
          tags: parseCommaList(tags),
          notes,
          context,
          interests: parseCommaList(interests),
          importantDates: parseImportantDates(importantDates),
          checkInCadenceDays
        })
      });

      if (!response.ok) {
        throw new Error("Failed to create person");
      }

      setPersonName("");
      setContactMethods("");
      setTags("");
      setInterests("");
      setImportantDates("");
      setContext("");
      setNotes("");
      setCheckInCadenceDays(30);
      await loadDashboard(session);
    } catch {
      setError("사람 등록에 실패했습니다.");
    } finally {
      setIsSubmittingPerson(false);
    }
  }

  async function handleRecordContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!session) {
      return;
    }

    if (!selectedPersonId || !summary.trim()) {
      setError("대상과 연락 요약을 입력해주세요.");
      return;
    }

    setIsSubmittingContact(true);
    setError(null);

    try {
      const response = await fetch("/api/contact-logs", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(await createAuthHeaders(session))
        },
        body: JSON.stringify({
          personId: selectedPersonId,
          contactedAt: new Date(contactedAt).toISOString(),
          channel,
          summary,
          nextAction
        })
      });

      if (!response.ok) {
        throw new Error("Failed to record contact");
      }

      setSummary("");
      setNextAction("");
      await loadDashboard(session);
    } catch {
      setError("연락 기록 저장에 실패했습니다.");
    } finally {
      setIsSubmittingContact(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen w-[min(1180px,calc(100vw-32px))] py-8">
      <header className="grid gap-6 pb-8 md:flex md:items-center md:justify-between">
        <div>
          <p className="mb-2 text-xs font-bold uppercase text-saffron">Anbu PoC</p>
          <h1 className="max-w-3xl text-4xl font-extrabold leading-none tracking-normal text-foreground md:text-6xl">
            사람과의 맥락을 기록하고 안부 타이밍을 봅니다.
          </h1>
        </div>
        <div className="flex min-h-11 items-center gap-3 whitespace-nowrap text-sm text-muted-foreground">
          {session ? (
            <>
              <span>{username}</span>
              <Button type="button" variant="outline" onClick={handleLogout}>
                로그아웃
              </Button>
            </>
          ) : authMode === "mock" ? (
            <form className="flex items-center gap-2" onSubmit={handleMockLogin}>
              <Input
                className="w-40"
                value={mockUsername}
                onChange={(event) => setMockUsername(event.target.value)}
                placeholder="username"
              />
              <Button type="submit">Mock 로그인</Button>
            </form>
          ) : (
            <Button type="button" onClick={() => signInWithPopup(getFirebaseAuth(), getGoogleAuthProvider())}>
              Google로 시작
            </Button>
          )}
        </div>
      </header>

      {error ? <p className="mb-4 rounded-md border border-destructive bg-card p-3 text-sm font-semibold text-destructive">{error}</p> : null}

      <section className="grid items-start gap-6 lg:grid-cols-[minmax(320px,0.85fr)_minmax(0,1.15fr)]">
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UsersRound className="text-primary" />
                사람 등록
              </CardTitle>
              <CardDescription>관계의 맥락과 다시 챙길 주기를 함께 저장합니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-5" onSubmit={handleCreatePerson}>
                <Label>
                  이름
                  <Input value={personName} onChange={(event) => setPersonName(event.target.value)} placeholder="홍길동" />
                </Label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Label>
                    관계
                    <select
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      value={relationshipType}
                      onChange={(event) => setRelationshipType(event.target.value as RelationshipType)}
                    >
                      {Object.entries(relationshipTypeLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Label>

                  <Label>
                    안부 주기
                    <Input
                      min={1}
                      type="number"
                      value={checkInCadenceDays}
                      onChange={(event) => setCheckInCadenceDays(Number(event.target.value))}
                    />
                  </Label>
                </div>

                <Label>
                  연락처
                  <Textarea
                    value={contactMethods}
                    onChange={(event) => setContactMethods(event.target.value)}
                    placeholder={"휴대폰 - 010-0000-0000\n이메일 - name@example.com"}
                    rows={3}
                  />
                </Label>

                <Label>
                  관계 맥락
                  <Textarea value={context} onChange={(event) => setContext(event.target.value)} placeholder="알게 된 경위, 가족 구성, 함께한 기억" rows={3} />
                </Label>

                <Label>
                  관심사
                  <Input value={interests} onChange={(event) => setInterests(event.target.value)} placeholder="등산, 커피, 책" />
                </Label>

                <Label>
                  중요한 날짜
                  <Textarea
                    value={importantDates}
                    onChange={(event) => setImportantDates(event.target.value)}
                    placeholder={"생일 - 1990-01-01\n결혼기념일 - 2020-05-10"}
                    rows={3}
                  />
                </Label>

                <Label>
                  태그
                  <Input value={tags} onChange={(event) => setTags(event.target.value)} placeholder="가족, 자주 연락" />
                </Label>

                <Label>
                  메모
                  <Textarea value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="다음에 기억할 사적인 단서" rows={3} />
                </Label>

                <Button type="submit" disabled={isSubmittingPerson || !session}>
                  {isSubmittingPerson ? "등록 중" : "사람 등록"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Send className="text-primary" />
                연락 기록
              </CardTitle>
              <CardDescription>만남, 전화, 메시지 후 기억할 내용을 남깁니다.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-5" onSubmit={handleRecordContact}>
                <Label>
                  대상
                  <select
                    className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    value={selectedPersonId}
                    onChange={(event) => setSelectedPersonId(event.target.value)}
                  >
                    {people.length === 0 ? <option value="">등록된 사람이 없습니다</option> : null}
                    {people.map((person) => (
                      <option key={person.id} value={person.id}>
                        {person.name}
                      </option>
                    ))}
                  </select>
                </Label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Label>
                    연락 시각
                    <Input type="datetime-local" value={contactedAt} onChange={(event) => setContactedAt(event.target.value)} />
                  </Label>
                  <Label>
                    방식
                    <select
                      className="h-10 rounded-md border border-input bg-background px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      value={channel}
                      onChange={(event) => setChannel(event.target.value as ContactChannel)}
                    >
                      {Object.entries(channelLabels).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Label>
                </div>

                <Label>
                  요약
                  <Textarea value={summary} onChange={(event) => setSummary(event.target.value)} placeholder="나눈 이야기와 기억할 분위기" rows={3} />
                </Label>

                <Label>
                  다음에 챙길 일
                  <Input value={nextAction} onChange={(event) => setNextAction(event.target.value)} placeholder="다음 주 병원 일정 물어보기" />
                </Label>

                <Button type="submit" disabled={isSubmittingContact || !session || people.length === 0}>
                  {isSubmittingContact ? "저장 중" : "연락 저장"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>안부 확인</CardTitle>
                <CardDescription>설정한 주기와 최근 연락을 바탕으로 정렬합니다.</CardDescription>
              </div>
              <Button type="button" variant="secondary" size="icon" onClick={() => loadDashboard()} aria-label="새로고침">
                <RefreshCw data-icon="inline-start" />
              </Button>
            </CardHeader>
            <CardContent>
              {session ? (
                checkIns.length > 0 ? (
                  <ol className="grid gap-3">
                    {checkIns.map((checkIn) => (
                      <li className="grid gap-2 rounded-lg border bg-background p-4" key={checkIn.id}>
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                          <span className="rounded-full bg-secondary px-2 py-1 text-secondary-foreground">
                            {checkIn.status === "due" ? "필요" : "예정"}
                          </span>
                          <time dateTime={checkIn.dueDate}>{formatDate(checkIn.dueDate)}</time>
                        </div>
                        <strong className="text-lg">{checkIn.personName}</strong>
                        <p className="text-sm leading-6 text-muted-foreground">{checkIn.reason}</p>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="leading-7 text-muted-foreground">안부 주기가 설정된 사람이 아직 없습니다.</p>
                )
              ) : (
                <p className="leading-7 text-muted-foreground">
                  {authMode === "mock" ? "username으로 mock 로그인하면 로컬 SQLite에 저장할 수 있습니다." : "Google 계정으로 로그인하면 관계 기록을 저장할 수 있습니다."}
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>사람 목록</CardTitle>
              <CardDescription>최근 수정된 관계 기록이 먼저 보입니다.</CardDescription>
            </CardHeader>
            <CardContent>
              {people.length > 0 ? (
                <ol className="grid gap-3">
                  {people.map((person) => (
                    <li className="grid gap-2 rounded-lg border bg-background p-4" key={person.id}>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <span className="rounded-full bg-primary/10 px-2 py-1 text-primary">{relationshipTypeLabels[person.relationshipType]}</span>
                        {person.checkInCadenceDays ? <span>{person.checkInCadenceDays}일마다 확인</span> : null}
                      </div>
                      <strong className="text-lg">{person.name}</strong>
                      {person.context ? <p className="text-sm leading-6 text-muted-foreground">{person.context}</p> : null}
                      {person.tags.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {person.tags.map((tag) => (
                            <em className="text-xs font-bold not-italic text-saffron" key={tag}>
                              {tag}
                            </em>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="leading-7 text-muted-foreground">아직 등록된 사람이 없습니다.</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="text-primary" />
                최근 연락
              </CardTitle>
              <CardDescription>가장 최근의 만남과 대화를 빠르게 회고합니다.</CardDescription>
            </CardHeader>
            <CardContent>
              {contactLogs.length > 0 ? (
                <ol className="grid gap-3">
                  {contactLogs.map((log) => (
                    <li className="grid gap-2 rounded-lg border bg-background p-4" key={log.id}>
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground">
                        <time dateTime={log.contactedAt}>{formatDateTime(log.contactedAt)}</time>
                        <span className="rounded-full bg-secondary px-2 py-1 text-secondary-foreground">{channelLabels[log.channel]}</span>
                      </div>
                      <strong className="text-lg">{peopleById.get(log.personId)?.name ?? "알 수 없는 사람"}</strong>
                      <p className="text-sm leading-6 text-muted-foreground">{log.summary}</p>
                      {log.nextAction ? <p className="text-sm font-semibold text-primary">{log.nextAction}</p> : null}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="leading-7 text-muted-foreground">아직 연락 기록이 없습니다.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </section>
    </main>
  );
}

async function createAuthHeaders(session: Session): Promise<HeadersInit> {
  if (session.provider === "mock") {
    return {
      "x-mock-username": session.username
    };
  }

  return {
    authorization: `Bearer ${await session.user.getIdToken()}`
  };
}

function parseCommaList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseContactMethods(value: string): ContactMethod[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [type, contactValue] = line.split(" - ");
      return {
        type: type.trim(),
        value: contactValue?.trim() ?? ""
      };
    });
}

function parseImportantDates(value: string): ImportantDate[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [label, date] = line.split(" - ");
      return {
        label: label.trim(),
        date: date?.trim() ?? ""
      };
    });
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
