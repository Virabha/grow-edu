"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";

import { AuthCard } from "@/components/layout/auth-shell";
import {
  ChallengeForm,
  CredentialsForm,
  SetupForm,
  type CodeFields,
  type CredentialsFields,
} from "@/features/auth/components/login-forms";
import {
  useCompleteSecondFactor,
  useConfirmSecondFactor,
  useLogin,
} from "@/features/auth/hooks/use-auth";
import { getApiError } from "@/lib/api/errors";
import type { SecondFactorSetupPayload } from "@/features/auth/types";
import type { FieldPath } from "react-hook-form";

const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

const codeSchema = z.object({
  code: z
    .string()
    .min(6, "Code must be at least 6 characters")
    .max(32, "Code is too long"),
});

type LoginStep =
  | { kind: "credentials" }
  | { kind: "challenge"; challengeToken: string }
  | { kind: "setup"; setupToken: string; setup: SecondFactorSetupPayload };

export default function LoginPage() {
  const login = useLogin();
  const completeSecondFactor = useCompleteSecondFactor();
  const confirmSecondFactor = useConfirmSecondFactor();
  const [loginStep, setLoginStep] = useState<LoginStep>({
    kind: "credentials",
  });
  const [copied, setCopied] = useState<"secret" | "uri" | "recovery" | null>(
    null,
  );

  const credentialsForm = useForm<CredentialsFields>({
    resolver: zodResolver(loginSchema),
  });

  const codeForm = useForm<CodeFields>({
    resolver: zodResolver(codeSchema),
  });

  function handleCredentialsSubmit(data: CredentialsFields) {
    login
      .mutateAsync(data)
      .then((result) => {
        if (!("secondFactorRequired" in result)) return;
        if (result.code === "SECOND_FACTOR_REQUIRED") {
          setLoginStep({
            kind: "challenge",
            challengeToken: result.challengeToken,
          });
        } else {
          setLoginStep({
            kind: "setup",
            setupToken: result.setupToken,
            setup: result.setup,
          });
        }
      })
      .catch((err: unknown) => {
        const apiError = getApiError(
          err,
          "Login failed. Please check your credentials.",
        );
        for (const [field, message] of Object.entries(apiError.fieldErrors)) {
          credentialsForm.setError(field as FieldPath<CredentialsFields>, {
            type: "server",
            message,
          });
        }
        if (Object.keys(apiError.fieldErrors).length === 0) {
          toast.error(apiError.message);
        }
      });
  }

  function handleChallengeSubmit(data: CodeFields) {
    if (loginStep.kind !== "challenge") return;
    completeSecondFactor
      .mutateAsync({
        challengeToken: loginStep.challengeToken,
        code: data.code,
      })
      .catch((err: unknown) => {
        toast.error(
          getApiError(err, "That code was not accepted. Please try again.")
            .message,
        );
      });
  }

  function handleSetupSubmit(data: CodeFields) {
    if (loginStep.kind !== "setup") return;
    confirmSecondFactor
      .mutateAsync({ challengeToken: loginStep.setupToken, code: data.code })
      .catch((err: unknown) => {
        toast.error(
          getApiError(err, "That code was not accepted. Please try again.")
            .message,
        );
      });
  }

  function copyToClipboard(text: string, which: "secret" | "uri" | "recovery") {
    navigator.clipboard.writeText(text).then(
      () => {
        setCopied(which);
        setTimeout(() => setCopied(null), 2000);
      },
      () => {
        toast.error("Could not copy to clipboard.");
      },
    );
  }

  return (
    <AuthCard>
      {loginStep.kind === "credentials" ? (
        <CredentialsForm
          form={credentialsForm}
          loading={login.isLoading}
          onSubmit={handleCredentialsSubmit}
        />
      ) : null}
      {loginStep.kind === "challenge" ? (
        <ChallengeForm
          form={codeForm}
          loading={completeSecondFactor.isLoading}
          onSubmit={handleChallengeSubmit}
          onStartOver={() => {
            codeForm.reset();
            setLoginStep({ kind: "credentials" });
          }}
        />
      ) : null}
      {loginStep.kind === "setup" ? (
        <SetupForm
          form={codeForm}
          loading={confirmSecondFactor.isLoading}
          setup={loginStep.setup}
          copied={copied}
          onCopy={copyToClipboard}
          onSubmit={handleSetupSubmit}
        />
      ) : null}
    </AuthCard>
  );
}
