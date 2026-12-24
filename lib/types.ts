export type Relation = "family" | "friend" | "partner" | "relative" | "other";
export type Kind = "call" | "visit" | "message" | "occasion";

export type Person = {
  id: string;
  user_id: string;
  name: string;
  relation: Relation;
  note: string | null;
  created_at: string;
};

export type PromiseRow = {
  id: string;
  user_id: string;
  person_id: string;
  title: string;
  due_on: string | null;
  due_time: string | null;
  status: "open" | "done";
  created_at: string;
  completed_at: string | null;
};

export type Reminder = {
  id: string;
  user_id: string;
  person_id: string;
  promise_id: string | null;
  title: string;
  kind: Kind;
  remind_on: string;
  remind_time: string | null;
  status: "pending" | "done";
  created_at: string;
  completed_at: string | null;
};

export type Draft = {
  action: "person" | "promise" | "reminder";
  kind?: Kind;
  personId?: string;
  personName: string;
  relation: Relation;
  title?: string;
  note?: string;
  dueOn?: string;
  remindOn?: string;
};
