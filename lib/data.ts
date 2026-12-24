import { getSupabase } from "@/lib/supabase";
import type { Draft, Kind, Person, PromiseRow, Relation, Reminder } from "@/lib/types";

function db() {
  const supabase = getSupabase();
  if (!supabase) throw new Error("missing-config");
  return supabase;
}

export async function listPeople(): Promise<Person[]> {
  const { data, error } = await db().from("people").select("*").order("name");
  if (error) throw error;
  return data ?? [];
}

export async function listPromises(): Promise<PromiseRow[]> {
  const { data, error } = await db()
    .from("promises")
    .select("*")
    .order("due_on", { ascending: true, nullsFirst: false });
  if (error) throw error;
  return data ?? [];
}

export async function listReminders(): Promise<Reminder[]> {
  const { data, error } = await db()
    .from("reminders")
    .select("*")
    .eq("status", "pending")
    .order("remind_on", { ascending: true });
  if (error) throw error;
  const rows = (data ?? []) as Reminder[];
  return rows.sort((a, b) => {
    if (a.remind_on !== b.remind_on) return a.remind_on.localeCompare(b.remind_on);
    if (a.remind_time && b.remind_time) return a.remind_time.localeCompare(b.remind_time);
    if (a.remind_time) return -1;
    if (b.remind_time) return 1;
    return 0;
  });
}

export async function listDoneReminders(): Promise<Reminder[]> {
  const { data, error } = await db()
    .from("reminders")
    .select("*")
    .eq("status", "done")
    .order("completed_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  return data ?? [];
}

export async function addPerson(userId: string, name: string, relation: Relation, note?: string) {
  const { data, error } = await db()
    .from("people")
    .insert({ user_id: userId, name: name.trim(), relation, note: note?.trim() || null })
    .select("*")
    .single();
  if (error) throw error;
  return data as Person;
}

export async function addPromise(
  userId: string,
  personId: string,
  title: string,
  dueOn?: string,
  dueTime?: string,
) {
  const { data, error } = await db()
    .from("promises")
    .insert({
      user_id: userId,
      person_id: personId,
      title: title.trim(),
      due_on: dueOn || null,
      due_time: dueTime || null,
      status: "open",
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as PromiseRow;
}

export async function addReminder(
  userId: string,
  input: {
    personId: string;
    title: string;
    kind: Kind;
    remindOn: string;
    remindTime?: string | null;
    promiseId?: string | null;
  },
) {
  const { data, error } = await db()
    .from("reminders")
    .insert({
      user_id: userId,
      person_id: input.personId,
      promise_id: input.promiseId ?? null,
      title: input.title.trim(),
      kind: input.kind,
      remind_on: input.remindOn,
      remind_time: input.remindTime || null,
      status: "pending",
    })
    .select("*")
    .single();
  if (error) throw error;
  return data as Reminder;
}

export async function updateReminder(
  id: string,
  input: {
    personId: string;
    title: string;
    kind: Kind;
    remindOn: string;
    remindTime?: string | null;
  },
) {
  const { data, error } = await db()
    .from("reminders")
    .update({
      person_id: input.personId,
      title: input.title.trim(),
      kind: input.kind,
      remind_on: input.remindOn,
      remind_time: input.remindTime || null,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;
  return data as Reminder;
}

export async function updatePromise(
  userId: string,
  id: string,
  input: {
    personId: string;
    title: string;
    dueOn?: string | null;
    dueTime?: string | null;
  },
) {
  const dueOn = input.dueOn || null;
  const dueTime = input.dueTime || null;
  const { data, error } = await db()
    .from("promises")
    .update({
      person_id: input.personId,
      title: input.title.trim(),
      due_on: dueOn,
      due_time: dueTime,
    })
    .eq("id", id)
    .select("*")
    .single();
  if (error) throw error;

  const { data: linked } = await db()
    .from("reminders")
    .select("id")
    .eq("promise_id", id)
    .eq("status", "pending")
    .limit(1);

  if (dueOn) {
    if (linked && linked.length > 0) {
      await db()
        .from("reminders")
        .update({
          person_id: input.personId,
          title: input.title.trim(),
          remind_on: dueOn,
          remind_time: dueTime,
        })
        .eq("id", linked[0].id);
    } else {
      await addReminder(userId, {
        personId: input.personId,
        title: input.title,
        kind: "occasion",
        remindOn: dueOn,
        remindTime: dueTime,
        promiseId: id,
      });
    }
  } else if (linked && linked.length > 0) {
    await db().from("reminders").delete().eq("promise_id", id).eq("status", "pending");
  }

  return data as PromiseRow;
}

export async function completePromise(id: string) {
  const doneAt = new Date().toISOString();
  const { error } = await db()
    .from("promises")
    .update({ status: "done", completed_at: doneAt })
    .eq("id", id);
  if (error) throw error;
  await db()
    .from("reminders")
    .update({ status: "done", completed_at: doneAt })
    .eq("promise_id", id)
    .eq("status", "pending");
}

export async function completeReminder(id: string) {
  const { error } = await db()
    .from("reminders")
    .update({ status: "done", completed_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw error;
}

export async function deletePerson(id: string) {
  const { error } = await db().from("people").delete().eq("id", id);
  if (error) throw error;
}

export async function deletePromise(id: string) {
  const { error } = await db().from("promises").delete().eq("id", id);
  if (error) throw error;
}

export async function deleteReminder(id: string) {
  const { error } = await db().from("reminders").delete().eq("id", id);
  if (error) throw error;
}

export async function saveDraft(userId: string, draft: Draft) {
  let personId = draft.personId;
  if (!personId) {
    const person = await addPerson(userId, draft.personName, draft.relation, draft.note);
    personId = person.id;
  }

  if (draft.action === "person") return;

  let promiseId: string | null = null;
  if (draft.action === "promise" && draft.title) {
    const promise = await addPromise(userId, personId, draft.title, draft.dueOn);
    promiseId = promise.id;
  }

  const remindOn = draft.remindOn || draft.dueOn;
  if (remindOn && draft.title) {
    await addReminder(userId, {
      personId,
      title: draft.title,
      kind: draft.kind || (draft.action === "promise" ? "occasion" : "call"),
      remindOn,
      promiseId,
    });
  }
}
