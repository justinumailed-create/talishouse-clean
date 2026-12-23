"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore } from "react";
import HomePinLocationSection from "@/components/build-mapsite/HomePinLocationSection";
import {
  defaultHomePinLocationValues,
  type HomePinLocationValues,
} from "@/components/build-mapsite/home-pin-types";
import AishaConvaiWidget from "@/components/talispros/AishaConvaiWidget";
import { useT } from "@/lib/i18n/client";
import { ASSISTANT_PERSONAS } from "@/lib/talispros/assistant-personas";
import {
  getHomeMarketClaimDraftSnapshot,
  persistableHomeMarketPhotoUrl,
  subscribeHomeMarketClaimDraft,
  writeHomeMarketClaimDraft,
} from "@/lib/talispros/home-market-claim-draft";
import {
  HOME_MARKET_ACCOUNT_TYPES,
  HOME_MARKET_BROKERAGE_MAX,
  HOME_MARKET_FIRST_NAME_MAX,
  HOME_MARKET_REQUIRED_STEPS,
  homeMarketAishaDynamicVariables,
  homeMarketAishaFirstMessage,
  homeMarketRegisterHref,
  homeMarketStage,
  homeMarketStepsDone,
  type HomeMarketDraft,
} from "@/lib/talispros/home-market-flow";
import {
  homeMarketDisplayName,
  isPlacedHomeMarket,
  type HomeMarketPin,
} from "@/lib/talisu/north-america-markets";
import { zoomForMapRadiusKm } from "@/lib/talispros/start-content";
import HomeMarketCelebration from "./HomeMarketCelebration";
import HomePagePreview from "./HomePagePreview";

const HOME_MARKET_ADDRESS_INPUT_ID = "home-market-location-street";
const HOME_MARKET_ADDRESS_INPUT_NAME = "home-market-location";
const HOME_MARKET_RADIUS_KM = 80;
const HOME_MARKET_MAP_PX = 320;

function startPin(market: HomeMarketPin): HomePinLocationValues {
  return {
    ...defaultHomePinLocationValues,
    // The visitor already placed this PIN on the map (Ralf, Nov 23).
    streetAddress: market.address ?? "",
    latitude: String(market.latitude),
    longitude: String(market.longitude),
    mapZoom: zoomForMapRadiusKm(market.latitude, HOME_MARKET_RADIUS_KM, HOME_MARKET_MAP_PX),
  };
}

/** The visitor searched an address or moved the Home PIN off the market point. */
function pinWasPlaced(pin: HomePinLocationValues, market: HomeMarketPin): boolean {
  if (isPlacedHomeMarket(market)) return true;
  if (pin.streetAddress.trim() || pin.reverseGeocodedAddress.trim()) return true;
  const lat = Number.parseFloat(pin.latitude);
  const lng = Number.parseFloat(pin.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return Math.abs(lat - market.latitude) > 1e-6 || Math.abs(lng - market.longitude) > 1e-6;
}

/**
 * Personalize: the form on the left (desktop floats over the page, phones
 * stack it first) and the visitor's own Mapsite building up behind it.
 * Personalize → Build Mapsite → Register this Market.
 */
export default function HomeMarketPersonalize({
  market,
  onBack,
}: {
  market: HomeMarketPin;
  onBack: () => void;
}) {
  const t = useT();
  const h = t.homeMarket;
  const d = t.demo;
  const router = useRouter();
  const ids = useId();
  const firstNameRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const restored = useSyncExternalStore(
    subscribeHomeMarketClaimDraft,
    () => getHomeMarketClaimDraftSnapshot(market.id),
    () => null,
  );
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [firstNameEdit, setFirstNameEdit] = useState<string | null>(null);
  const [accountTypeEdit, setAccountTypeEdit] = useState<HomeMarketDraft["accountType"] | undefined>(undefined);
  const [brokerageEdit, setBrokerageEdit] = useState<string | null>(null);
  const [photoUrlEdit, setPhotoUrlEdit] = useState<string | null>(null);
  const [pinEdit, setPinEdit] = useState<HomePinLocationValues | null>(null);
  const [builtEdit, setBuiltEdit] = useState<boolean | null>(null);
  const firstName = firstNameEdit ?? restored?.firstName ?? "";
  const accountType = accountTypeEdit !== undefined ? accountTypeEdit : (restored?.accountType ?? null);
  const brokerage = brokerageEdit ?? restored?.brokerage ?? "";
  const photoUrl = photoUrlEdit ?? restored?.photoUrl ?? "";
  const pin = useMemo(
    () => pinEdit ?? (restored ? { ...startPin(market), ...restored.pin } : startPin(market)),
    [pinEdit, restored, market],
  );
  const built = builtEdit ?? restored?.built ?? false;
  /** Aisha's post-build call. Mounted by the Build Mapsite click. */
  const [aishaLive, setAishaLive] = useState(false);
  const [nudge, setNudge] = useState(false);
  /** Congratulations moment right after Build Mapsite (Ralf, Nov 23). */
  const [celebrate, setCelebrate] = useState(false);

  const draft = useMemo<HomeMarketDraft>(
    () => ({
      firstName,
      accountType,
      brokerage,
      photoUrl,
      pinPlaced: pinWasPlaced(pin, market),
      homeAddress: (pin.streetAddress.trim() || pin.reverseGeocodedAddress.trim()).split(",").slice(0, 2).join(","),
    }),
    [firstName, accountType, brokerage, photoUrl, pin, market],
  );
  const stage = homeMarketStage(draft, built);
  const done = homeMarketStepsDone(draft);

  useEffect(() => {
    return () => {
      if (photoUrl.startsWith("blob:")) URL.revokeObjectURL(photoUrl);
    };
  }, [photoUrl]);

  useEffect(() => {
    if (!hydrated) return;
    writeHomeMarketClaimDraft({
      marketId: market.id,
      place: market.address ?? "",
      firstName,
      accountType,
      brokerage,
      photoUrl,
      pin,
      built,
    });
  }, [hydrated, market.id, market.address, firstName, accountType, brokerage, photoUrl, pin, built]);

  function setPin(next: HomePinLocationValues | ((current: HomePinLocationValues) => HomePinLocationValues)) {
    setPinEdit((current) => {
      const base = current ?? (restored ? { ...startPin(market), ...restored.pin } : startPin(market));
      return typeof next === "function" ? next(base) : next;
    });
  }

  function handlePhotoFile(file: File | undefined) {
    if (!file || !file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? persistableHomeMarketPhotoUrl(reader.result) : "";
      setPhotoUrlEdit((current) => {
        const previous = current ?? restored?.photoUrl ?? "";
        if (previous.startsWith("blob:")) URL.revokeObjectURL(previous);
        return result || URL.createObjectURL(file);
      });
    };
    reader.onerror = () => {
      setPhotoUrlEdit((current) => {
        const previous = current ?? restored?.photoUrl ?? "";
        if (previous.startsWith("blob:")) URL.revokeObjectURL(previous);
        return URL.createObjectURL(file);
      });
    };
    reader.readAsDataURL(file);
  }

  function persistDraft(nextBuilt = built) {
    writeHomeMarketClaimDraft({
      marketId: market.id,
      place: market.address ?? "",
      firstName,
      accountType,
      brokerage,
      photoUrl,
      pin,
      built: nextBuilt,
    });
  }

  function handleAction() {
    if (stage === "personalize") {
      setNudge(true);
      if (!firstName.trim()) firstNameRef.current?.focus();
      return;
    }
    if (stage === "build") {
      setNudge(false);
      setBuiltEdit(true);
      persistDraft(true);
      // Start Aisha's call from this click, so the browser counts it as the gesture for audio and mic.
      setAishaLive(true);
      setCelebrate(true);
      return;
    }
    if (accountType) {
      persistDraft(true);
      router.push(homeMarketRegisterHref(accountType, market));
    }
  }

  const previewRef = useRef<HTMLDivElement>(null);
  /** Close the Congratulations moment and land on their Mapsite (phones scroll to it). */
  const endCelebration = useCallback(() => {
    setCelebrate(false);
    if (window.matchMedia("(max-width: 1023px)").matches) {
      previewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, []);

  const actionLabel = stage === "register" ? h.registerMarket : stage === "build" ? h.buildMapsite : h.personalize;

  return (
    <div className="relative flex min-h-0 flex-1 flex-col lg:block" data-testid="home-market-personalize-flow" data-stage={stage}>
      {/* Desktop: the Mapsite fills the area behind the form. Phones: below it. */}
      <div ref={previewRef} className="order-2 h-[38rem] lg:absolute lg:inset-0 lg:h-auto lg:pl-[min(34rem,42vw)]">
        <HomePagePreview
          market={market}
          draft={draft}
          built={built}
          pin={pin}
          onUpdatePicture={() => photoInputRef.current?.click()}
        />
      </div>
      {celebrate ? <HomeMarketCelebration firstName={firstName} onDone={endCelebration} /> : null}

      <div className="order-1 w-full bg-white lg:absolute lg:inset-y-0 lg:left-0 lg:z-10 lg:w-[min(34rem,42vw)] lg:overflow-y-auto lg:border-r lg:border-black/5 lg:shadow-[12px_0_40px_rgba(0,0,0,0.12)]">
        <div className="px-5 pb-6 pt-5 sm:px-7">
          <button
            type="button"
            onClick={onBack}
            className="text-[13px] font-semibold text-[#046BD9] underline-offset-2 hover:underline"
            data-testid="home-market-back"
          >
            ← {h.backToMap}
          </button>
          <p className="m-0 mt-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
            {homeMarketDisplayName(market)}
          </p>
          <div className="mt-1 flex items-baseline justify-between gap-3">
            <h1 className="m-0 text-[22px] font-semibold leading-tight text-neutral-950">{h.formTitle}</h1>
            <span className="shrink-0 text-[12px] font-medium text-neutral-500" data-testid="home-market-steps">
              {h.stepsDone.replace("{done}", String(built ? HOME_MARKET_REQUIRED_STEPS : done)).replace("{total}", String(HOME_MARKET_REQUIRED_STEPS))}
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-100" aria-hidden>
            <div
              className="h-full rounded-full bg-[#046BD9] transition-[width] duration-500"
              style={{ width: `${((built ? HOME_MARKET_REQUIRED_STEPS : done) / HOME_MARKET_REQUIRED_STEPS) * 100}%` }}
            />
          </div>

          {built ? (
            <div className="mt-6" data-testid="home-market-good-job">
              <div className="flex items-start gap-3">
                <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full shadow-[0_6px_14px_rgba(0,0,0,0.14)] ring-1 ring-black/10">
                  <Image
                    src={ASSISTANT_PERSONAS.aisha.portraitSrc}
                    alt={h.aishaName}
                    fill
                    sizes="64px"
                    className="object-cover"
                    style={{ objectPosition: "center 16%" }}
                  />
                </span>
                <div className="relative rounded-2xl rounded-tl-sm bg-[#f4f6f8] px-4 py-3 text-[15px] leading-relaxed text-neutral-900">
                  <p className="m-0 text-[14px] text-neutral-700" data-testid="home-market-good-job-text">
                    {h.registerHint}
                  </p>
                </div>
              </div>
              {aishaLive ? (
                <div
                  className="relative mt-4 h-[36rem] min-h-[36rem] overflow-visible rounded-2xl bg-white ring-1 ring-black/10"
                  data-testid="home-market-aisha-live"
                >
                  <AishaConvaiWidget
                    embed="inline"
                    autoStart
                    dynamicVariables={homeMarketAishaDynamicVariables(firstName, market, accountType)}
                    firstMessage={homeMarketAishaFirstMessage(firstName)}
                  />
                </div>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[13px] font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    setAishaLive(false);
                    setCelebrate(false);
                    setBuiltEdit(false);
                  }}
                  className="text-neutral-600 underline-offset-2 hover:underline"
                >
                  {h.editDetails}
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-6">
              <div>
                <label htmlFor={`${ids}-first`} className="text-sm font-medium text-neutral-800">
                  {h.firstNameLabel}
                </label>
                <input
                  id={`${ids}-first`}
                  ref={firstNameRef}
                  type="text"
                  autoComplete="given-name"
                  maxLength={HOME_MARKET_FIRST_NAME_MAX}
                  value={firstName}
                  onChange={(event) => setFirstNameEdit(event.target.value)}
                  placeholder={h.firstNamePlaceholder}
                  data-testid="home-market-first-name"
                  className="mt-1.5 h-11 w-full rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/20"
                />
              </div>

              <div>
                <label htmlFor={`${ids}-brokerage`} className="text-sm font-medium text-neutral-800">
                  {h.brokerageLabel}
                </label>
                <input
                  id={`${ids}-brokerage`}
                  type="text"
                  autoComplete="organization"
                  maxLength={HOME_MARKET_BROKERAGE_MAX}
                  value={brokerage}
                  onChange={(event) => setBrokerageEdit(event.target.value)}
                  placeholder={h.brokeragePlaceholder}
                  data-testid="home-market-brokerage"
                  className="mt-1.5 h-11 w-full rounded-xl border border-neutral-200 bg-white px-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900/20"
                />
              </div>

              <fieldset>
                <legend className="text-sm font-medium text-neutral-800">{h.accountLabel}</legend>
                <div className="mt-1.5 grid grid-cols-1 gap-2">
                  {HOME_MARKET_ACCOUNT_TYPES.map((type) => {
                    const active = accountType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setAccountTypeEdit(type)}
                        data-testid={`home-market-account-${type}`}
                        className={`rounded-xl border px-3 py-2.5 text-left transition ${
                          active
                            ? "border-[#046BD9] bg-[#046BD9]/5 ring-2 ring-[#046BD9]/30"
                            : "border-neutral-200 bg-white hover:border-neutral-400"
                        }`}
                      >
                        <span className="block text-[14px] font-semibold leading-snug text-neutral-950">{h.accountTypes[type]}</span>
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <div>
                <label htmlFor={`${ids}-photo`} className="text-sm font-medium text-neutral-800">
                  {h.photoLabel}
                </label>
                <p className="mt-0.5 text-[12px] leading-snug text-neutral-500">{h.photoHint}</p>
                <div
                  className="mt-1.5 flex min-h-11 w-full items-center gap-3 rounded-md border border-neutral-200 bg-neutral-50 px-2 py-1.5"
                  data-testid="home-market-photo-control"
                >
                  <input
                    id={`${ids}-photo`}
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    tabIndex={-1}
                    data-testid="home-market-photo"
                    onChange={(event) => {
                      handlePhotoFile(event.target.files?.[0]);
                      event.target.value = "";
                    }}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    data-testid="home-market-photo-choose"
                    onClick={() => photoInputRef.current?.click()}
                    className="shrink-0 rounded-md bg-[#046BD9] bg-[linear-gradient(180deg,#3a93e4_0%,#046bd9_46%,#0357b0_100%)] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0558b3] tsplits-btn tsplits-btn-blue"
                  >
                    {photoUrl ? h.photoReplaceFile : h.photoChooseFile}
                  </button>
                  {photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={photoUrl}
                      alt={h.photoSelectedAlt}
                      data-testid="home-market-photo-thumb"
                      className="h-9 w-9 shrink-0 rounded-md object-cover ring-1 ring-black/10"
                    />
                  ) : (
                    <span className="text-[13px] text-neutral-700" data-testid="home-market-photo-empty">
                      {h.photoNoFileSelected}
                    </span>
                  )}
                </div>
              </div>

              <div data-testid="home-market-home-pin">
                <HomePinLocationSection
                  values={pin}
                  pinImage={null}
                  onChange={(values) => setPin((current) => ({ ...current, ...values }))}
                  onPinImageChange={() => undefined}
                  mode="essentials"
                  variant="demo"
                  stacked
                  homeMarketMap
                  addressInputId={HOME_MARKET_ADDRESS_INPUT_ID}
                  addressInputName={HOME_MARKET_ADDRESS_INPUT_NAME}
                  demoCopy={{
                    step1Title: h.homePinTitle,
                    step1Hint: h.homePinHint,
                    addressLabel: d.addressFieldLabel,
                    addressPlaceholder: d.addressPlaceholder,
                    addressLookupUnavailable: d.addressLookupUnavailable,
                    step2Title: d.step2Title,
                    step2Hint: d.step2Hint,
                    coordsLabel: d.coordsLabel,
                    manualPlacement: d.manualPlacement,
                    nearby: d.nearby,
                  }}
                />
              </div>
            </div>
          )}

          {nudge && stage === "personalize" ? (
            <p role="alert" className="mt-5 rounded-xl bg-amber-50 px-3 py-2 text-[13px] leading-snug text-amber-900">
              {h.missingSteps}
            </p>
          ) : null}

          <button
            type="button"
            onClick={handleAction}
            data-testid="home-market-action"
            data-stage={stage}
            className={`mt-5 flex h-12 w-full items-center justify-center rounded-md text-[16px] font-semibold text-white transition ${
              stage === "personalize"
                ? "bg-neutral-400 hover:bg-neutral-500"
                : "bg-[#046BD9] shadow-[0_6px_14px_rgba(4,107,217,0.3)] hover:bg-[#0558b3]"
            }`}
          >
            {actionLabel}
          </button>
          <p className="m-0 mt-4 text-[12px] font-semibold text-neutral-500" data-testid="home-market-aisha-label">
            {h.aishaName}
          </p>
        </div>
      </div>
    </div>
  );
}
