"use client";

import { Loader2 } from "lucide-react";
import { RichDocumentView } from "@/components/rich-document-view";
import {
  useAnswerInlineQuestion,
  useInlineAnswers,
  useRichContent,
} from "@/lib/hooks/use-course-player";
import type {
  InlineQuestion,
  RichBlock,
  RichLessonContent,
} from "@/lib/api/services/course-player";
import { isEmptyRichDocument, type RichNode } from "@/lib/rich-document";
import { InlineQuestionCard } from "./inline-question";

function articleDocument(data: RichLessonContent): RichNode[] {
  if (data.blocksRich && data.blocksRich.length > 0) return data.blocksRich;
  return [];
}

function questionsById(blocks: RichBlock[]): Map<string, InlineQuestion> {
  const map = new Map<string, InlineQuestion>();
  for (const block of blocks) {
    if (block.type !== "QUESTION") continue;
    const question = block.question;
    if (typeof question !== "object" || question === null) continue;
    const row = question as InlineQuestion;
    if (typeof row.questionId !== "string") continue;
    map.set(row.questionId, {
      questionId: row.questionId,
      type: typeof row.type === "string" ? row.type : "",
      prompt: row.prompt,
      options: Array.isArray(row.options) ? row.options : [],
    });
  }
  return map;
}

export function RichContentViewer({
  batchId,
  lessonId,
}: {
  batchId: string;
  lessonId: string;
}) {
  const { data, isLoading, isError } = useRichContent(batchId, lessonId, true);
  const { data: answers = [] } = useInlineAnswers(batchId, lessonId, true);
  const answerQuestion = useAnswerInlineQuestion(batchId, lessonId);

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center py-16">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <p className="px-4 py-16 text-center text-sm text-muted-foreground">
        This article could not be loaded.
      </p>
    );
  }

  const document = articleDocument(data);
  if (isEmptyRichDocument(document)) {
    return (
      <p className="px-4 py-16 text-center text-sm text-muted-foreground">
        This article has no content yet.
      </p>
    );
  }

  const questions = questionsById(data.blocks ?? []);

  return (
    <article className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
      <RichDocumentView
        value={document}
        className="text-sm leading-relaxed text-foreground"
        renderInlineQuestion={(questionId) => {
          const question = questions.get(questionId);
          if (!question) return null;
          return (
            <InlineQuestionCard
              question={question}
              saved={answers.find((row) => row.questionId === questionId)}
              pending={
                answerQuestion.isPending &&
                answerQuestion.variables?.questionId === questionId
              }
              onSubmit={(response) =>
                answerQuestion.mutate({ questionId, response })
              }
            />
          );
        }}
      />
    </article>
  );
}
