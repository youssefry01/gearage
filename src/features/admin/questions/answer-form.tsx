"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ANSWER_MAX } from "@/domain/questions";
import { StatusLine } from "../ui/controls";
import { Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { answerQuestionAction, hideQuestionAction } from "./questions.actions";

/** Answers in place. What is saved here is on the product page at once. */
export function AnswerForm({
  id,
  answer,
  hidden,
}: {
  id: string;
  answer: string | null;
  hidden: boolean;
}) {
  const t = useTranslations("Admin.questions");
  const [text, setText] = useState(answer ?? "");
  const save = useAdminAction(answerQuestionAction, { success: t("saved") });
  const hide = useAdminAction(hideQuestionAction);
  const busy = save.pending || hide.pending;
  return (
    <form
      noValidate
      className="flex w-full flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.run({ id, answer: text });
      }}
    >
      <Textarea
        label={t("answer")}
        hint={t("answerHint")}
        rows={3}
        dir="auto"
        maxLength={ANSWER_MAX}
        value={text}
        onChange={(e) => setText(e.target.value)}
        error={save.fields.answer}
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy || text.trim() === (answer ?? "")}>
          {t(answer ? "change" : "publish")}
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => hide.run({ id, hidden: !hidden })}>
          {t(hidden ? "show" : "hide")}
        </Button>
      </div>
      <StatusLine message={save.message ?? hide.message} />
    </form>
  );
}
