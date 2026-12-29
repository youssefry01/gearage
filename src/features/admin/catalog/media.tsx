"use client";

import { ArrowDown, ArrowUp, ImagePlus, Star, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useId, useState } from "react";
import { Button, buttonStyles } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { StatusLine } from "../ui/controls";
import { Check, Input, Select, Textarea } from "../ui/fields";
import { useAdminAction } from "../ui/use-admin-action";
import { arrangeShowcaseAction, saveImagesAction, saveShowcaseAction } from "./catalog.actions";

type Stored = { key: string; url: string };

function useUpload(scope: "products" | "showcase", productId: string) {
  const t = useTranslations("Admin.errors");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const upload = async (files: FileList | null): Promise<Stored[]> => {
    const out: Stored[] = [];
    setBusy(true);
    setError(null);
    for (const file of files ?? []) {
      const body = new FormData();
      body.set("file", file);
      body.set("scope", scope);
      body.set("productId", productId);
      try {
        const res = await fetch("/api/admin/images", { method: "POST", body });
        const json = (await res.json()) as {
          ok: boolean;
          data?: Stored;
          error?: { details?: { issue?: string } };
        };
        if (json.ok && json.data) out.push(json.data);
        else {
          const issue = json.error?.details?.issue;
          setError(issue && t.has(issue as never) ? t(issue as never) : t("generic"));
          break;
        }
      } catch {
        setError(t("network"));
        break;
      }
    }
    setBusy(false);
    return out;
  };
  return { upload, busy, error };
}

function FileButton({
  label,
  busy,
  multiple,
  onPick,
}: {
  label: string;
  busy: boolean;
  multiple?: boolean;
  onPick: (files: FileList | null) => void;
}) {
  const id = useId();
  return (
    <>
      <input
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple={multiple}
        disabled={busy}
        className="peer sr-only"
        onChange={(e) => {
          onPick(e.target.files);
          e.target.value = "";
        }}
        data-testid="upload-input"
      />
      <label
        htmlFor={id}
        className={`${buttonStyles({ variant: "secondary" })} peer-focus-visible:outline-ring cursor-pointer peer-focus-visible:outline-2 peer-disabled:opacity-50`}
      >
        <ImagePlus aria-hidden className="size-4" />
        {label}
      </label>
    </>
  );
}

function Arrange({
  i,
  count,
  move,
  remove,
  name,
}: {
  i: number;
  count: number;
  move: (i: number, by: number) => void;
  remove: (i: number) => void;
  name: string;
}) {
  const t = useTranslations("Admin.product");
  return (
    <span className="flex">
      <Button
        variant="ghost"
        size="icon"
        disabled={i === 0}
        onClick={() => move(i, -1)}
        aria-label={t("moveUp", { title: name })}
      >
        <ArrowUp aria-hidden className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        disabled={i === count - 1}
        onClick={() => move(i, 1)}
        aria-label={t("moveDown", { title: name })}
      >
        <ArrowDown aria-hidden className="size-4" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        onClick={() => remove(i)}
        aria-label={t("removeItem", { title: name })}
      >
        <Trash2 aria-hidden className="size-4" />
      </Button>
    </span>
  );
}
const shift = <T,>(list: T[], i: number, by: number): T[] => {
  const next = [...list];
  const [m] = next.splice(i, 1);
  next.splice(i + by, 0, m!);
  return next;
};

const CREDIT_FIELDS = ["credit", "sourceUrl", "license", "licenseUrl"] as const;
export type EditorImage = {
  id: string;
  url: string;
  altEn: string;
  altAr: string;
  fillsFrame: boolean;
} & Record<(typeof CREDIT_FIELDS)[number], string>;

function Thumb({ url, fills = false }: { url: string; fills?: boolean }) {
  return (
    <Image
      src={url}
      alt=""
      width={96}
      height={96}
      unoptimized
      className={`border-border rounded-control product-picture size-24 shrink-0 border ${fills ? "object-cover" : "object-contain"}`}
    />
  );
}

export function ImageManager({ productId, images }: { productId: string; images: EditorImage[] }) {
  const t = useTranslations("Admin.product");
  const c = useTranslations("Admin.common");
  const router = useRouter();
  const [list, setList] = useState(images);
  // A picture that was just added joins the list; what is typed or moved but not saved yet stays.
  const [stored, setStored] = useState(images);
  if (stored !== images) {
    setStored(images);
    const before = new Set(stored.map((i) => i.id));
    const now = new Set(images.map((i) => i.id));
    setList((l) => [...l.filter((i) => now.has(i.id)), ...images.filter((i) => !before.has(i.id))]);
  }
  const { upload, busy, error } = useUpload("products", productId);
  const { run, pending, message, fields } = useAdminAction(saveImagesAction, {
    success: c("saved"),
  });
  return (
    <div className="flex flex-col gap-4">
      {list.length === 0 ? (
        <p className="text-small text-muted-foreground">{t("noImages")}</p>
      ) : (
        <ol className="flex flex-col gap-4">
          {list.map((img, i) => (
            <li
              key={img.id}
              className="flex flex-wrap items-start gap-3"
              data-testid="product-image"
            >
              <div className="flex w-24 flex-col gap-1">
                <Thumb url={img.url} fills={img.fillsFrame} />
                {i === 0 ? (
                  <span
                    className="text-muted-foreground flex min-h-11 items-center justify-center gap-1.5 text-xs"
                    data-testid="main-image"
                  >
                    <Star aria-hidden className="size-4 fill-current" />
                    {t("mainImage")}
                  </span>
                ) : (
                  <Button
                    variant="ghost"
                    className="gap-1.5 px-0! text-xs"
                    onClick={() => setList((l) => shift(l, i, -i))}
                    aria-label={t("makeMain", { title: t("image", { number: i + 1 }) })}
                  >
                    <Star aria-hidden className="size-4" />
                    {t("setMain")}
                  </Button>
                )}
              </div>
              <div className="grid min-w-0 flex-1 basis-60 gap-2 sm:grid-cols-2">
                <Input
                  label={t("altEn")}
                  dir="ltr"
                  maxLength={200}
                  value={img.altEn}
                  error={fields[`images.${i}.altEn`]}
                  onChange={(e) =>
                    setList((l) => l.map((x) => (x === img ? { ...x, altEn: e.target.value } : x)))
                  }
                />
                <Input
                  label={t("altAr")}
                  dir="rtl"
                  lang="ar"
                  maxLength={200}
                  value={img.altAr}
                  error={fields[`images.${i}.altAr`]}
                  onChange={(e) =>
                    setList((l) => l.map((x) => (x === img ? { ...x, altAr: e.target.value } : x)))
                  }
                />
                <div className="sm:col-span-2">
                  <Check
                    label={t("fillsFrame")}
                    checked={img.fillsFrame}
                    onChange={(e) =>
                      setList((l) =>
                        l.map((x) => (x === img ? { ...x, fillsFrame: e.target.checked } : x)),
                      )
                    }
                  />
                </div>
                <details
                  className="sm:col-span-2"
                  open={CREDIT_FIELDS.some((k) => fields[`images.${i}.${k}`]) || undefined}
                >
                  <summary className="text-small hover:text-link min-h-11 content-center">
                    {img.credit ? t("photoBy", { name: img.credit }) : t("photoCredit")}
                  </summary>
                  <p className="text-small text-muted-foreground pb-2">{t("photoCreditHint")}</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    {CREDIT_FIELDS.map((k) => (
                      <Input
                        key={k}
                        label={t(`photo.${k}`)}
                        dir={k.endsWith("Url") ? "ltr" : "auto"}
                        type={k.endsWith("Url") ? "url" : "text"}
                        maxLength={k.endsWith("Url") ? 500 : k === "credit" ? 160 : 60}
                        value={img[k]}
                        error={fields[`images.${i}.${k}`]}
                        onChange={(e) =>
                          setList((l) =>
                            l.map((x) => (x === img ? { ...x, [k]: e.target.value } : x)),
                          )
                        }
                      />
                    ))}
                  </div>
                </details>
              </div>
              <Arrange
                i={i}
                count={list.length}
                name={t("image", { number: i + 1 })}
                move={(n, by) => setList((l) => shift(l, n, by))}
                remove={(n) => setList((l) => l.filter((_, x) => x !== n))}
              />
            </li>
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <FileButton
          label={busy ? t("uploading") : t("addImages")}
          busy={busy}
          multiple
          onPick={async (f) => {
            const done = await upload(f);
            if (done.length > 0) router.refresh();
          }}
        />
        {list.length > 0 || images.length > 0 ? (
          <Button
            disabled={pending}
            onClick={() => run({ productId, images: list.map(({ url: _url, ...image }) => image) })}
          >
            {t("saveImages")}
          </Button>
        ) : null}
      </div>
      <p className="text-small text-muted-foreground">{t("imageRules")}</p>
      {list.length > 0 ? (
        <p className="text-small text-muted-foreground">{t("fillsFrameHint")}</p>
      ) : null}
      <StatusLine message={error ? { tone: "bad", text: error } : message} />
    </div>
  );
}

type BlockType = "IMAGE" | "IMAGE_TEXT" | "FEATURE" | "VIDEO";
export type EditorBlock = {
  id: string;
  type: BlockType;
  imageUrl: string | null;
  values: Record<string, string>;
};

export function ShowcaseManager({
  productId,
  blocks,
}: {
  productId: string;
  blocks: EditorBlock[];
}) {
  const t = useTranslations("Admin.product");
  const c = useTranslations("Admin.common");
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(0);
  const arrange = useAdminAction(arrangeShowcaseAction, { success: c("saved") });
  const order = (list: EditorBlock[]) => arrange.run({ productId, ids: list.map((b) => b.id) });
  const close = () => setEditing(null);
  return (
    <div className="flex flex-col gap-4">
      {blocks.length === 0 && editing !== "new" ? (
        <p className="text-small text-muted-foreground">{t("noShowcase")}</p>
      ) : null}
      <ol className="divide-border divide-y">
        {blocks.map((b, i) => (
          <li key={b.id} className="flex flex-col gap-3 py-3">
            <div className="flex flex-wrap items-center gap-3">
              {b.imageUrl ? <Thumb url={b.imageUrl} /> : null}
              <span className="min-w-0 flex-1 basis-40 font-medium">
                {t(`blocks.${b.type}`)}{" "}
                <bdi className="text-muted-foreground font-normal">
                  {b.values.titleEn || b.values.imageAltEn}
                </bdi>
              </span>
              <Button
                variant="secondary"
                aria-expanded={editing === b.id}
                onClick={() => setEditing(editing === b.id ? null : b.id)}
              >
                {c("edit")}
              </Button>
              <Arrange
                i={i}
                count={blocks.length}
                name={t("block", { number: i + 1 })}
                move={(n, by) => order(shift(blocks, n, by))}
                remove={(n) => order(blocks.filter((_, x) => x !== n))}
              />
            </div>
            {editing === b.id ? <BlockForm productId={productId} block={b} onDone={close} /> : null}
          </li>
        ))}
      </ol>
      {editing === "new" ? (
        <BlockForm key={adding} productId={productId} block={null} onDone={close} />
      ) : (
        <Button
          variant="secondary"
          className="self-start"
          onClick={() => {
            setAdding((n) => n + 1);
            setEditing("new");
          }}
        >
          {t("addBlock")}
        </Button>
      )}
      <StatusLine message={arrange.message} />
    </div>
  );
}

function BlockForm({
  productId,
  block,
  onDone,
}: {
  productId: string;
  block: EditorBlock | null;
  onDone: () => void;
}) {
  const t = useTranslations("Admin.product");
  const c = useTranslations("Admin.common");
  const [type, setType] = useState<BlockType>(block?.type ?? "IMAGE_TEXT");
  const [key, setKey] = useState(block?.values.imageKey ?? "");
  const [picked, setPicked] = useState<string | null>(null);
  const shown = picked ?? block?.imageUrl;
  const { upload, busy, error } = useUpload("showcase", productId);
  const { run, pending, message, fields } = useAdminAction(saveShowcaseAction, {
    onSuccess: onDone,
  });
  const picture = type === "IMAGE" || type === "IMAGE_TEXT";
  const text = type === "IMAGE_TEXT" || type === "FEATURE";
  const f = (name: string, ar: boolean) => ({
    name,
    defaultValue: block?.values[name] ?? "",
    error: fields[name],
    dir: ar ? "rtl" : "ltr",
    ...(ar ? { lang: "ar" } : {}),
  });
  return (
    <form
      noValidate
      className="border-border rounded-control flex flex-col gap-4 border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const d = new FormData(e.currentTarget);
        const x = (n: string) => String(d.get(n) ?? "");
        run({
          id: block?.id ?? null,
          productId,
          type,
          imageKey: picture ? key : "",
          imageAltEn: x("imageAltEn"),
          imageAltAr: x("imageAltAr"),
          titleEn: x("titleEn"),
          titleAr: x("titleAr"),
          bodyEn: x("bodyEn"),
          bodyAr: x("bodyAr"),
          captionEn: x("captionEn"),
          captionAr: x("captionAr"),
          videoUrl: type === "VIDEO" ? x("videoUrl") : "",
          credit: x("credit"),
          licenseNote: x("licenseNote"),
        });
      }}
    >
      <Select
        label={t("blockType")}
        value={type}
        onChange={(e) => setType(e.target.value as BlockType)}
      >
        {(["IMAGE_TEXT", "IMAGE", "FEATURE", "VIDEO"] as const).map((b) => (
          <option key={b} value={b}>
            {t(`blocks.${b}`)}
          </option>
        ))}
      </Select>
      <div className="grid gap-4 sm:grid-cols-2">
        {text ? (
          <>
            <Input label={t("headingEn")} maxLength={160} {...f("titleEn", false)} />
            <Input label={t("headingAr")} maxLength={160} {...f("titleAr", true)} />
            <Textarea label={t("textEn")} maxLength={2000} {...f("bodyEn", false)} />
            <Textarea label={t("textAr")} maxLength={2000} {...f("bodyAr", true)} />
          </>
        ) : null}
        {type === "VIDEO" ? (
          <Input
            label={t("video")}
            hint={t("videoHint")}
            className="sm:col-span-2"
            {...f("videoUrl", false)}
          />
        ) : null}
        {picture ? (
          <>
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              {shown ? <Thumb url={shown} /> : null}
              <FileButton
                label={busy ? t("uploading") : t(shown ? "changeImage" : "pickImage")}
                busy={busy}
                onPick={async (files) => {
                  const [done] = await upload(files);
                  if (done) {
                    setKey(done.key);
                    setPicked(done.url);
                  }
                }}
              />
              <p className="text-small text-muted-foreground">
                {picked ? t("imageReady") : key ? null : t("imageNeeded")}
              </p>
              {error || fields.imageKey ? (
                <p role="alert" className="text-small text-danger">
                  {error ?? fields.imageKey}
                </p>
              ) : null}
            </div>
            <Input label={t("altEn")} maxLength={200} {...f("imageAltEn", false)} />
            <Input label={t("altAr")} maxLength={200} {...f("imageAltAr", true)} />
          </>
        ) : null}
        <Input label={t("captionEn")} maxLength={300} {...f("captionEn", false)} />
        <Input label={t("captionAr")} maxLength={300} {...f("captionAr", true)} />
        <Input label={t("credit")} maxLength={200} {...f("credit", false)} />
        <Input
          label={t("license")}
          hint={t("licenseHint")}
          maxLength={300}
          {...f("licenseNote", false)}
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={pending || busy}>
          {c("save")}
        </Button>
        <Button variant="ghost" onClick={onDone}>
          {c("cancel")}
        </Button>
      </div>
      <StatusLine message={message} />
    </form>
  );
}
