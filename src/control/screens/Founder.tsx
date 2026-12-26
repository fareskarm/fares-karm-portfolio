import { useState } from "react";
import type { FounderContent, ProductItem } from "@/content/parts";
import { useDraft } from "../draftContext";
import { EditorPanel, Line, LinkList, PictureField, Text, TextList } from "../fields";
import { s } from "../strings";
import { Panel, ScreenHead, Switch } from "../ui";
import ListScreen from "./ListScreen";

const t = s.founder;

const emptyProduct: ProductItem = {
  id: "",
  tag: "",
  title: "",
  titleArabic: "",
  text: "",
  facts: [],
  cover: "",
  coverAlt: "",
  links: [],
};

/** The form of one product: its name first, then the strip's words, picture and buttons. */
function ProductEditor({
  product,
  onSave,
  onDelete,
  onClose,
}: {
  product: ProductItem | null;
  onSave: (next: ProductItem) => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const before = product ?? emptyProduct;
  const [form, setForm] = useState(before);
  const [tried, setTried] = useState(false);
  const set = (patch: Partial<ProductItem>) => setForm((now) => ({ ...now, ...patch }));
  const built: ProductItem = {
    ...form,
    tag: form.tag.trim(),
    title: form.title.trim(),
    titleArabic: form.titleArabic.trim(),
    text: form.text.trim(),
    facts: form.facts.map((fact) => fact.trim()).filter(Boolean),
  };

  return (
    <EditorPanel
      title={product ? t.products.editTitle : t.products.newTitle}
      dirty={JSON.stringify(built) !== JSON.stringify(before)}
      saveLabel={product ? s.list.save : t.products.add}
      removeLabel={product ? t.products.remove : undefined}
      onSave={() => {
        setTried(true);
        if (built.title) onSave(built);
      }}
      onDelete={onDelete}
      onClose={onClose}
    >
      <Line
        label={t.product.name}
        error={tried && !built.title ? t.product.nameError : undefined}
        value={form.title}
        onChange={(title) => set({ title })}
      />
      <Line label={t.product.arabic} value={form.titleArabic} onChange={(titleArabic) => set({ titleArabic })} dir="rtl" />
      <Line label={t.product.tag} hint={t.product.tagHint} value={form.tag} onChange={(tag) => set({ tag })} />
      <Text label={t.product.text} rows={4} value={form.text} onChange={(text) => set({ text })} />
      <TextList
        label={t.product.facts}
        hint={t.product.factsHint}
        values={form.facts}
        onChange={(facts) => set({ facts })}
        one={t.product.fact}
        add={t.product.addFact}
      />
      <PictureField label={t.brand.cover} value={form.cover} onChange={(cover) => set({ cover })} wide />
      {/* Only a picture can be described. */}
      {form.cover && (
        <Line label={s.fields.describe} hint={s.fields.describeHint} value={form.coverAlt} onChange={(coverAlt) => set({ coverAlt })} />
      )}
      <LinkList
        label={t.brand.links}
        hint={t.brand.linksHint}
        links={form.links}
        onChange={(links) => set({ links })}
        one={t.brand.link}
        add={t.brand.addLink}
      />
      <div className="rounded-2xl border border-line p-4">
        <Switch
          label={s.list.hidden}
          hint={s.list.hiddenHint}
          checked={!!form.hidden}
          onChange={(on) => set({ hidden: on || undefined })}
        />
      </div>
    </EditorPanel>
  );
}

/**
 * The founder section: the brand, then what came out of it. The products are a list like
 * any other of the dashboard: add as many as there are, reorder them, hide one.
 */
export default function Founder() {
  const { content, change } = useDraft();
  const { founder } = content;
  const set = (patch: Partial<FounderContent>) => change((now) => ({ ...now, founder: { ...now.founder, ...patch } }));

  return (
    <div>
      <ScreenHead kicker={s.fields.kicker} title={t.title} lead={t.lead} />

      <div className="mt-8 space-y-6">
        <Panel title={t.brand.title}>
          <Line label={s.fields.smallLine} value={founder.kicker} onChange={(kicker) => set({ kicker })} />
          <Line label={s.fields.headline} value={founder.headline} onChange={(headline) => set({ headline })} />
          <Text label={t.brand.text} hint={t.brand.textHint} rows={6} value={founder.text} onChange={(text) => set({ text })} />
          <TextList
            label={t.brand.roles}
            hint={t.brand.rolesHint}
            values={founder.roles}
            onChange={(roles) => set({ roles })}
            one={t.brand.role}
            add={t.brand.addRole}
          />
          <PictureField label={t.brand.cover} value={founder.cover} onChange={(cover) => set({ cover })} wide />
          {founder.cover && (
            <>
              <Line
                label={s.fields.describe}
                hint={s.fields.describeHint}
                value={founder.coverAlt}
                onChange={(coverAlt) => set({ coverAlt })}
              />
              <Line
                label={t.brand.arabic}
                hint={t.brand.arabicHint}
                value={founder.nameArabic}
                onChange={(nameArabic) => set({ nameArabic })}
                dir="rtl"
              />
            </>
          )}
          <LinkList
            label={t.brand.links}
            hint={t.brand.linksHint}
            links={founder.links}
            onChange={(links) => set({ links })}
            one={t.brand.link}
            add={t.brand.addLink}
          />
        </Panel>

        <Panel>
          <ListScreen
            embedded
            words={t.products}
            items={founder.products}
            onChange={(edit) => change((now) => ({ ...now, founder: { ...now.founder, products: edit(now.founder.products) } }))}
            primary={(product) => product.title}
            secondary={(product) => [product.tag, ...product.facts].filter(Boolean).join(" · ")}
            picture={(product) => product.cover || undefined}
            searchText={(product) => `${product.title} ${product.titleArabic} ${product.tag} ${product.text}`}
            idPrefix="product"
            editor={({ item, onSave, onDelete, onClose }) => (
              <ProductEditor key={item?.id ?? "new"} product={item} onSave={onSave} onDelete={onDelete} onClose={onClose} />
            )}
          />
        </Panel>
      </div>
    </div>
  );
}
