"use client";

import { useState, useTransition } from "react";
import { checkRegisterPinAction } from "@/app/register/pin-form-actions";
import { completeRegisterTestingOfferAction } from "@/app/register/root/free/actions";
import { useT } from "@/lib/i18n/client";
import { fmt } from "@/lib/i18n/format";
import type { RegisterTestingOfferAccount } from "@/lib/talisu/register-testing-offer";

const FIELD =
  "mt-1 block w-full rounded-md border border-neutral-300 bg-white px-3 py-2 text-[15px] text-neutral-950 outline-none focus:border-[#046BD9] focus:ring-2 focus:ring-[#046BD9]/30";

export default function RegisterTestingOfferForm({
  account,
}: {
  account: RegisterTestingOfferAccount;
}) {
  const copy = useT().talisu.register.testingOffer;
  const [firstName, setFirstName] = useState("");
  const [middleName, setMiddleName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [rootAccount, setRootAccount] = useState("");
  const [fastCode, setFastCode] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function checkCode() {
    setError("");
    startTransition(async () => {
      const result = await checkRegisterPinAction({
        firstName,
        middleName,
        lastName,
        rootAccount: account === "derivative" ? rootAccount : "",
      });
      if (!result.ok) {
        setFastCode("");
        setError(copy.errors[result.error] ?? copy.errors.failed);
        return;
      }
      setFastCode(result.fastCode);
    });
  }

  function submit() {
    setError("");
    if (!fastCode) {
      setError(copy.needCheck);
      return;
    }
    startTransition(async () => {
      const result = await completeRegisterTestingOfferAction({
        account,
        firstName,
        middleName,
        lastName,
        email,
        phone,
        rootAccount: account === "derivative" ? rootAccount : "",
      });
      if (!result.ok) {
        setError(copy.errors[result.error] ?? copy.errors.failed);
        return;
      }
      window.location.assign(result.redirectUrl);
    });
  }

  return (
    <form
      className="rounded-xl border border-neutral-200 bg-white px-4 py-5 sm:px-5"
      data-testid="register-testing-offer-form"
      data-account={account}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <h1 className="m-0 text-[26px] font-semibold leading-tight text-neutral-950">
        {copy.formTitle}
      </h1>
      <p className="mt-2 mb-0 text-[15px] leading-snug text-neutral-700">{copy.formIntro}</p>
      <p className="mt-2 mb-0 text-[14px] font-semibold text-neutral-950">
        {fmt(copy.formAccount, { account: copy.accounts[account] })}
      </p>

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block text-[13px] font-semibold text-neutral-800">
          {copy.firstName}
          <input
            className={FIELD}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
            autoComplete="given-name"
            required
          />
        </label>
        <label className="block text-[13px] font-semibold text-neutral-800">
          {copy.lastName}
          <input
            className={FIELD}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
            autoComplete="family-name"
            required
          />
        </label>
      </div>
      <label className="mt-3 block text-[13px] font-semibold text-neutral-800">
        {copy.middleName}
        <input
          className={FIELD}
          value={middleName}
          onChange={(event) => setMiddleName(event.target.value)}
          autoComplete="additional-name"
        />
      </label>
      <label className="mt-3 block text-[13px] font-semibold text-neutral-800">
        {copy.email}
        <input
          className={FIELD}
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          autoComplete="email"
          required
        />
      </label>
      <label className="mt-3 block text-[13px] font-semibold text-neutral-800">
        {copy.phone}
        <input
          className={FIELD}
          type="tel"
          value={phone}
          onChange={(event) => setPhone(event.target.value)}
          autoComplete="tel"
        />
      </label>
      {account === "derivative" ? (
        <label className="mt-3 block text-[13px] font-semibold text-neutral-800">
          {copy.rootAccount}
          <input
            className={FIELD}
            value={rootAccount}
            onChange={(event) => setRootAccount(event.target.value)}
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            required
          />
        </label>
      ) : null}

      <button
        type="button"
        onClick={checkCode}
        disabled={pending}
        data-testid="register-testing-offer-check"
        className="mt-4 inline-flex min-h-11 items-center justify-center rounded-md bg-[#046BD9] px-4 text-[14px] font-semibold text-white hover:bg-[#0358b3] disabled:opacity-70 tsplits-btn tsplits-btn-blue"
      >
        {pending ? copy.checking : copy.check}
      </button>
      {fastCode ? (
        <p className="mt-2 mb-0 text-[14px] text-neutral-800" data-testid="register-testing-offer-fast-code">
          {fmt(copy.assigned, { code: fastCode.toUpperCase() })}
        </p>
      ) : null}
      {error ? (
        <p className="mt-2 mb-0 text-[14px] text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        data-testid="register-testing-offer-submit"
        className="mt-4 inline-flex min-h-11 w-full items-center justify-center rounded-md bg-[#046BD9] px-4 text-[15px] font-semibold text-white hover:bg-[#0358b3] disabled:opacity-70 tsplits-btn tsplits-btn-blue"
      >
        {pending ? copy.submitting : copy.submit}
      </button>
    </form>
  );
}
